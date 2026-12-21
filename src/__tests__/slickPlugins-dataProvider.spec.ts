/**
 * Plugins on data providers: CellExternalCopyManager driven by real Ctrl+C / Ctrl+V keydowns through the
 * Clipboard API on an index-keyed, FlexTable-like provider, and CheckboxSelectColumn driven by real checkbox
 * clicks on such a provider (with SlickRowKeySelection) and on a DataView.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Column, EditorArguments, GridOption } from '../models';
import { SlickEvent, SlickRange, SlickRowIndexMapKeys, SlickRowKeySelection } from '../slick.core';
import { SlickDataView } from '../slick.dataview';
import { TextEditor } from '../slick.editors';
import { SlickGrid } from '../slick.grid';
import { SlickCellExternalCopyManager } from '../plugins/slick.cellexternalcopymanager';
import { SlickCellSelectionModel } from '../plugins/slick.cellselectionmodel';
import { SlickCheckboxSelectColumn } from '../plugins/slick.checkboxselectcolumn';
import { SlickRowSelectionModel } from '../plugins/slick.rowselectionmodel';

const COL_NAMES = ['name', 'code', 'note'];

const makeStore = (count: number) => Array.from({ length: count }, (_, i) => [`Name ${i}`, `code${i}`, `note${i}`]);

/** FlexTable-like provider: value arrays, a reversed rowIndexMap view, store indexes as keys, rowData() a copy. */
function flexLikeProvider(store: string[][]) {
  const provider: any = {
    dataProviderType: 'Flex.',
    rowKeyType: 'index',
    store,
    rowIndexMap: store.map((_, i) => store.length - 1 - i),
    version: 0,
    onRowsChanged: new SlickEvent(),
    onRowCountChanged: new SlickEvent(),
    colIndexFromName: (name: string) => (COL_NAMES.indexOf(name) < 0 ? undefined : COL_NAMES.indexOf(name)),
    setSourceObject: (source: string[][]) => { provider.store = source; },
    getSourceObject: () => provider.store,
    rowCount: () => provider.rowIndexMap.length,
    rowIsLoaded: (row: number) => row >= 0 && row < provider.rowIndexMap.length,
    rowMetadata: () => null,
    storeRow: (row: number) => (provider.rowIndexMap[row] === undefined ? undefined : provider.store[provider.rowIndexMap[row]]),
    rowData: (row: number) => {
      const values = provider.storeRow(row);
      return values ? Object.fromEntries(COL_NAMES.map((name, i) => [name, values[i]])) : undefined;
    },
    getValueByColName: (row: number, name: string) => provider.storeRow(row)?.[COL_NAMES.indexOf(name)],
    setValueByColName: (row: number, name: string, value: any) => { provider.storeRow(row)[COL_NAMES.indexOf(name)] = value; },
    getValueByColObject: (row: number, column: Column) => provider.storeRow(row)?.[(column as any).viewColIndex],
    setValueByColObject: (row: number, column: Column, value: any) => { provider.storeRow(row)[(column as any).viewColIndex] = value; },
    reverse: () => {
      provider.rowIndexMap = provider.rowIndexMap.slice().reverse();
      provider.version++;
      provider.onRowsChanged.notify({});
    },
  };
  const keys = new SlickRowIndexMapKeys(() => provider.rowIndexMap, () => provider.version);
  provider.rowKey = (row: number) => keys.rowKey(row);
  provider.rowIndexFromKey = (key: any) => keys.rowIndexFromKey(key);
  provider.keyVersion = () => keys.keyVersion();
  return provider;
}

/** An old-fork (bf) editor: unflagged, reads and writes through grid.getDataProvider() at args.rowIndex. */
function LegacyUpperEditor(this: any, args: EditorArguments) {
  let input: HTMLInputElement;
  let defaultValue: any;
  this.init = () => {
    input = document.createElement('input');
    args.container.appendChild(input);
  };
  this.destroy = () => input.remove();
  this.focus = () => input.focus();
  this.loadValue = () => {
    defaultValue = args.grid.getDataProvider().getValueByColName(args.rowIndex!, args.column.field);
    input.value = defaultValue == null ? '' : defaultValue;
  };
  this.serializeValue = () => input.value;
  this.applyValue = (state: any) => args.grid.getDataProvider().setValueByColName(args.rowIndex!, args.column.field, String(state).toUpperCase());
  this.isValueChanged = () => input.value !== String(defaultValue);
  this.validate = () => ({ valid: true, msg: null });
  this.init();
}

describe('plugins on data providers', () => {
  let grids: SlickGrid<any, Column>[] = [];
  let containers: HTMLDivElement[] = [];
  let clipText = '';

  beforeEach(() => {
    clipText = '';
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: {
        writeText: vi.fn((text: string) => { clipText = text; return Promise.resolve(); }),
        readText: vi.fn(() => Promise.resolve(clipText)),
      },
    });
  });

  afterEach(() => {
    grids.forEach((grid) => grid.destroy(true));
    containers.forEach((container) => container.remove());
    grids = [];
    containers = [];
    delete (navigator as any).clipboard;
  });

  const createGrid = (data: any, columns: Column[], options: GridOption): SlickGrid<any, Column> => {
    const container = document.createElement('div');
    container.style.width = '600px';
    container.style.height = '250px';
    document.body.appendChild(container);
    containers.push(container);
    const grid = new SlickGrid(container, data, columns, {
      enableCellNavigation: true,
      rowHeight: 25,
      devMode: { containerClientWidth: 600 },
      errorCallback: vi.fn(),
      ...options,
    });
    grids.push(grid);
    return grid;
  };

  const cellNode = (grid: SlickGrid<any, Column>, row: number, cell: number) =>
    grid.getContainerNode().querySelector<HTMLElement>(`.slick-row[data-row="${row}"] .slick-cell.l${cell}`);
  const rowCheckbox = (grid: SlickGrid<any, Column>, row: number) =>
    cellNode(grid, row, 0)!.querySelector<HTMLInputElement>('input[type=checkbox]')!;
  const headerCheckbox = (grid: SlickGrid<any, Column>) =>
    grid.getContainerNode().querySelector<HTMLInputElement>('.slick-header-column input[type=checkbox]')!;

  /** Presses Ctrl+<key> on the active cell, then lets the async clipboard read/write settle. */
  const pressCtrl = async (grid: SlickGrid<any, Column>, key: string) => {
    const target = grid.getContainerNode().querySelector('.slick-cell.active')!;
    target.dispatchEvent(new KeyboardEvent('keydown', { key, ctrlKey: true, bubbles: true, cancelable: true }));
    await new Promise((resolve) => setTimeout(resolve, 0));
  };

  describe('CellExternalCopyManager on an index-keyed provider', () => {
    const createCopyGrid = () => {
      const provider = flexLikeProvider(makeStore(5));
      const grid = createGrid(provider, [
        { id: 'name', name: 'Name', field: 'name', width: 140 },
        { id: 'code', name: 'Code', field: 'code', width: 120, editor: TextEditor as any },
        { id: 'note', name: 'Note', field: 'note', width: 120, editor: LegacyUpperEditor as any },
      ], { editable: true, autoEdit: false, defaultEditorApi: 'dp' });
      grid.setSelectionModel(new SlickCellSelectionModel());
      grid.registerPlugin(new SlickCellExternalCopyManager());
      return { grid, provider };
    };

    const copyViewRowZero = async (grid: SlickGrid<any, Column>) => {
      cellNode(grid, 0, 0)!.click();
      grid.getSelectionModel()!.setSelectedRanges([new SlickRange(0, 0, 0, 2)]);
      await pressCtrl(grid, 'c');
    };

    const pasteAtViewRowTwo = async (grid: SlickGrid<any, Column>) => {
      cellNode(grid, 2, 0)!.click();
      await pressCtrl(grid, 'v');
    };

    it('renders the last store row in view row 0', () => {
      const { grid } = createCopyGrid();
      expect(cellNode(grid, 0, 0)!.textContent).toBe('Name 4');
    });

    it('copies the store row behind the view row to the clipboard on Ctrl+C', async () => {
      const { grid } = createCopyGrid();
      await copyViewRowZero(grid);
      expect(clipText).toBe('Name 4\tcode4\tnote4\r\n');
    });

    it('pastes into the store row behind the target view row on Ctrl+V, through built-in and legacy editors', async () => {
      const { grid, provider } = createCopyGrid();
      await copyViewRowZero(grid);
      await pasteAtViewRowTwo(grid);
      expect(provider.store[2]).toEqual(['Name 4', 'code4', 'NOTE4']);
    });

    it('leaves the copied store row unchanged by the paste', async () => {
      const { grid, provider } = createCopyGrid();
      await copyViewRowZero(grid);
      await pasteAtViewRowTwo(grid);
      expect(provider.store[4]).toEqual(['Name 4', 'code4', 'note4']);
    });

    it('re-renders the pasted view row', async () => {
      const { grid } = createCopyGrid();
      await copyViewRowZero(grid);
      await pasteAtViewRowTwo(grid);
      expect(cellNode(grid, 2, 2)!.textContent).toBe('NOTE4');
    });
  });

  describe('CheckboxSelectColumn on an index-keyed provider with SlickRowKeySelection', () => {
    const createCheckGrid = () => {
      const provider = flexLikeProvider(makeStore(6));
      const checkbox = new SlickCheckboxSelectColumn({ hideInFilterHeaderRow: true });
      const grid = createGrid(provider, [
        checkbox.getColumnDefinition() as Column,
        { id: 'name', name: 'Name', field: 'name', width: 140 },
      ], { multiSelect: true });
      grid.setSelectionModel(new SlickRowSelectionModel({ selectActiveRow: false }));
      grid.registerPlugin(checkbox);
      const keySelection = new SlickRowKeySelection(grid);
      provider.onRowsChanged.subscribe(() => grid.invalidate());
      return { grid, provider, keySelection };
    };

    const checkFirstTwoRows = (grid: SlickGrid<any, Column>) => {
      rowCheckbox(grid, 0).click();
      rowCheckbox(grid, 1).click();
    };

    it('selects the clicked view rows', () => {
      const { grid } = createCheckGrid();
      checkFirstTwoRows(grid);
      expect(grid.getSelectedRows().slice().sort()).toEqual([0, 1]);
    });

    it('records the store-index keys of the clicked rows', () => {
      const { grid, keySelection } = createCheckGrid();
      checkFirstTwoRows(grid);
      expect(keySelection.getSelectedKeys().slice().sort()).toEqual([4, 5]);
    });

    it('moves the selection with its data through a provider sort', () => {
      const { grid, provider } = createCheckGrid();
      checkFirstTwoRows(grid);
      provider.reverse();
      expect(grid.getSelectedRows().slice().sort()).toEqual([4, 5]);
    });

    it('renders the moved row checked and the row now at the top unchecked after the sort', () => {
      const { grid, provider } = createCheckGrid();
      checkFirstTwoRows(grid);
      provider.reverse();
      expect(cellNode(grid, 5, 1)!.textContent).toBe('Name 5');
      expect(rowCheckbox(grid, 5).checked).toBe(true);
      expect(rowCheckbox(grid, 0).checked).toBe(false);
    });

    it('selects every row and key from the header checkbox after the sort', () => {
      const { grid, provider, keySelection } = createCheckGrid();
      checkFirstTwoRows(grid);
      provider.reverse();
      headerCheckbox(grid).click();
      expect(grid.getSelectedRows().length).toBe(6);
      expect(keySelection.getSelectedKeys().length).toBe(6);
    });
  });

  describe('CheckboxSelectColumn on a DataView', () => {
    const createDataViewGrid = () => {
      const dataView = new SlickDataView();
      dataView.setItems(Array.from({ length: 6 }, (_, i) => ({ id: `id${i}`, name: `Item ${i}` })));
      const checkbox = new SlickCheckboxSelectColumn({ hideInFilterHeaderRow: true, applySelectOnAllPages: true });
      const grid = createGrid(dataView, [
        checkbox.getColumnDefinition() as Column,
        { id: 'name', name: 'Name', field: 'name', width: 140 },
      ], { multiSelect: true });
      grid.setSelectionModel(new SlickRowSelectionModel({ selectActiveRow: false }));
      grid.registerPlugin(checkbox);
      dataView.syncGridSelection(grid, true);
      dataView.onRowCountChanged.subscribe(() => { grid.updateRowCount(); grid.render(); });
      dataView.onRowsChanged.subscribe((_e, args) => { grid.invalidateRows(args.rows); grid.render(); });
      return { grid, dataView };
    };

    it('selects every row and DataView id from the header checkbox', () => {
      const { grid, dataView } = createDataViewGrid();
      headerCheckbox(grid).click();
      expect(grid.getSelectedRows().length).toBe(6);
      expect(dataView.getAllSelectedIds().length).toBe(6);
    });

    it('drops the id of a row unchecked after select all', () => {
      const { grid, dataView } = createDataViewGrid();
      headerCheckbox(grid).click();
      rowCheckbox(grid, 3).click();
      expect(dataView.getAllSelectedIds()).not.toContain('id3');
    });
  });
});
