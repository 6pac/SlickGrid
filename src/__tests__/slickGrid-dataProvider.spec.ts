import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Column, GridOption, SlickDataProvider } from '../models';
import { SlickGrid } from '../slick.grid';
import { DataProviderFactory, SlickArrayDataProvider, SlickBaseDataProvider, SlickDataViewDataProvider, SlickRowIndexMapKeys } from '../slick.core';
import { SlickDataView } from '../slick.dataview';
import { TextEditor as InputEditor } from '../slick.editors';

const COL_NAMES = ['name', 'size'];

const columns: Column[] = [
  { id: 'name', field: 'name', name: 'Name', width: 80, editor: InputEditor as any },
  { id: 'size', field: 'size', name: 'Size', width: 80, editor: InputEditor as any },
];

function makeItems(count: number) {
  return Array.from({ length: count }, (_, i) => ({ id: i, name: `row ${i}`, size: i * 10 }));
}

/** An index-addressed, index-keyed provider: rows are value arrays behind a rowIndexMap. */
function makeIndexedProvider(count: number) {
  const store = Array.from({ length: count }, (_, i) => [`row ${i}`, i * 10]);
  const provider: any = {
    dataProviderType: 'Test.Indexed',
    store,
    rowIndexMap: store.map((_, i) => i),
    version: 0,
    unloaded: new Set<number>(),
    rowKeyType: 'index',
    colIndexFromName: (name: string) => (COL_NAMES.includes(name) ? COL_NAMES.indexOf(name) : undefined),
    setSourceObject: vi.fn((next: any[]) => { provider.store = next; provider.rowIndexMap = next.map((_, i) => i); provider.version++; }),
    getSourceObject: () => provider.store,
    rowCount: () => provider.rowIndexMap.length,
    rowIsLoaded: (row: number) => row >= 0 && row < provider.rowIndexMap.length && !provider.unloaded.has(provider.rowIndexMap[row]),
    rowMetadata: () => null,
    rowData: (row: number) => (provider.rowIsLoaded(row) ? { name: provider.store[provider.rowIndexMap[row]][0], size: provider.store[provider.rowIndexMap[row]][1] } : undefined),
    getValueByColObject: vi.fn((row: number, column: Column) => provider.store[provider.rowIndexMap[row]][column.viewColIndex!]),
    getValueByColName: (row: number, name: string) => provider.store[provider.rowIndexMap[row]][COL_NAMES.indexOf(name)],
    rowKey: (row: number) => keys.rowKey(row),
    rowIndexFromKey: (key: number | string) => keys.rowIndexFromKey(key),
    keyVersion: () => provider.version,
  };
  const keys = new SlickRowIndexMapKeys(() => provider.rowIndexMap, () => provider.version);
  return provider;
}

/** A provider of your own over row objects, with only `dataProviderType`, `rowCount()` and `rowData()`. */
class RowsProvider extends SlickBaseDataProvider {
  dataProviderType = 'Test.Rows';

  rowCount() {
    return this.dataObject.length;
  }

  rowData(row: number) {
    return this.dataObject[row];
  }
}

/** A column-oriented provider: cells are read by `getValueByColName()` without building a row. */
class ColumnStoreProvider extends SlickBaseDataProvider {
  dataProviderType = 'Test.Columns';
  columnValues: Record<string, any[]> = {
    name: ['col 0', 'col 1', 'col 2'],
    size: [5, 15, 25],
  };

  rowCount() {
    return this.columnValues.name.length;
  }

  rowData(row: number) {
    return { name: this.columnValues.name[row], size: this.columnValues.size[row] };
  }

  getValueByColName(row: number, colName: string) {
    return this.columnValues[colName]?.[row];
  }
}

describe('SlickGrid data provider wiring', () => {
  let grid: SlickGrid<any, Column> | undefined;
  let container: HTMLDivElement;

  afterEach(() => {
    grid?.destroy(true);
    container?.remove();
  });

  const createGrid = (data: any, options: GridOption = {}, gridColumns = columns): SlickGrid<any, Column> => {
    container = document.createElement('div');
    container.style.width = '600px';
    container.style.height = '300px';
    document.body.appendChild(container);
    grid = new SlickGrid(container, data, gridColumns.map((column) => ({ ...column })) as Column[], {
      enableCellNavigation: true,
      editable: true,
      devMode: {},
      ...options,
    });
    return grid;
  };

  describe('built-in providers', () => {
    it('wraps an array and a DataView, and reads through the provider', () => {
      const items = makeItems(3);
      const arrayGrid = createGrid(items);
      expect(arrayGrid.getDataProvider()).toBeInstanceOf(SlickArrayDataProvider);
      expect(arrayGrid.getDataProvider().getSourceObject()).toBe(items);
      expect(arrayGrid.getDataLength()).toBe(3);
      expect(arrayGrid.getDataItem(1)).toBe(items[1]);
      expect(arrayGrid.getCellValue(2, 'size')).toBe(20);
      expect(arrayGrid.getItemMetadaWhenExists(0)).toBeNull();
      arrayGrid.destroy(true);
      container.remove();

      const dv = new SlickDataView({});
      dv.setItems(makeItems(4));
      const dvGrid = createGrid(dv);
      expect(dvGrid.getDataProvider()).toBeInstanceOf(SlickDataViewDataProvider);
      expect(dvGrid.getDataLength()).toBe(4);
      expect(container.getAttribute('aria-rowcount')).toBe('5');
    });

    it('treats undefined data as empty', () => {
      const emptyGrid = createGrid(undefined);
      expect(emptyGrid.getDataLength()).toBe(0);
      expect(emptyGrid.getData()).toBeUndefined();
    });

    it('re-wraps new data from setData() and from assigning the data directly', () => {
      const g = createGrid(makeItems(2));
      const first = g.getDataProvider();
      const next = makeItems(5);
      g.setData(next);
      expect(g.getDataProvider()).not.toBe(first);
      expect(g.getDataProvider().getSourceObject()).toBe(next);
      expect(g.getDataLength()).toBe(5);

      const dv = new SlickDataView({});
      dv.setItems(makeItems(3));
      (g as any).data = dv;
      expect(g.getDataProvider()).toBeInstanceOf(SlickDataViewDataProvider);
      expect(g.getData()).toBe(dv);
    });

    it('translates column indexes to fields for the provider', () => {
      const g = createGrid(makeItems(2));
      expect(g.getDataProvider().getValueByColIndex(1, 1)).toBe(10);
      expect(g.getColumns().every((column) => column.viewColIndex === undefined)).toBe(true);
    });

    it('still asks getDataItem() whether a row is loaded, so overrides keep working', () => {
      const g = createGrid(makeItems(3));
      vi.spyOn(g, 'getDataItem').mockReturnValue(null);
      g.setActiveCell(0, 1);
      g.editActiveCell(InputEditor as any, true);
      expect(g.getCellEditor()).toBeFalsy();
    });

    it('passes the provider in onBeforeEditCell, onCellChange and onAddNewRow', () => {
      const items = makeItems(2);
      const g = createGrid(items, { enableAddRow: true, autoEdit: false });
      const onBeforeEditCell = vi.fn();
      const onCellChange = vi.fn();
      const onAddNewRow = vi.fn();
      g.onBeforeEditCell.subscribe(onBeforeEditCell);
      g.onCellChange.subscribe(onCellChange);
      g.onAddNewRow.subscribe(onAddNewRow);

      g.setActiveCell(0, 0);
      g.editActiveCell();
      expect(onBeforeEditCell.mock.calls[0][1].provider).toBe(g.getDataProvider());
      const input = container.querySelector('input') as HTMLInputElement;
      input.value = 'edited';
      g.getEditorLock().commitCurrentEdit();
      expect(onCellChange.mock.calls[0][1].provider).toBe(g.getDataProvider());

      g.setActiveCell(2, 0);
      g.editActiveCell();
      (container.querySelector('input') as HTMLInputElement).value = 'new';
      g.getEditorLock().commitCurrentEdit();
      expect(onAddNewRow.mock.calls[0][1].provider).toBe(g.getDataProvider());
    });

    it('gates edits with allowEditFn(row, cell, grid, dataProvider)', () => {
      const allowEditFn = vi.fn((row: number) => row !== 1);
      const g = createGrid(makeItems(2), { allowEditFn, autoEdit: false });
      g.setActiveCell(1, 0);
      g.editActiveCell();
      expect(g.getCellEditor()).toBeFalsy();
      expect(allowEditFn).toHaveBeenCalledWith(1, 0, g, g.getDataProvider());
      g.setActiveCell(0, 0);
      g.editActiveCell();
      expect(g.getCellEditor()).toBeTruthy();
    });

    it('gives autosize the provider and probes the first row through it', () => {
      const g = createGrid(makeItems(3), {}, [{ id: 'size', field: 'size', name: 'Size', width: 80, autoSize: { autosizeMode: 'CTI' } as any }]);
      const internals = g as any;
      const getValueByColName = vi.spyOn(g.getDataProvider(), 'getValueByColName');
      const getColWidth = vi.spyOn(internals, 'getColWidth');
      internals.getColAutosizeWidth(g.getColumns()[0], 0, internals._canvasNode, false, 0);
      expect(getValueByColName).toHaveBeenCalledWith(0, 'size');
      expect(getColWidth.mock.calls[0][2].provider).toBe(g.getDataProvider());
    });
  });

  describe('external providers', () => {
    it('uses options.dataProvider, resolves viewColIndex and renders through getValueByColObject', () => {
      const provider = makeIndexedProvider(5);
      const g = createGrid(provider, { dataProvider: provider });
      expect(g.getDataProvider()).toBe(provider);
      expect(g.getColumns().map((column) => column.viewColIndex)).toEqual([0, 1]);
      g.render();
      expect(provider.getValueByColObject).toHaveBeenCalled();
      expect(g.getCellNode(2, 0)?.textContent).toBe('row 2');

      g.setColumns([...g.getColumns()].reverse());
      expect(g.getColumns().map((column) => column.viewColIndex)).toEqual([1, 0]);
      g.invalidate();
      expect(g.getCellNode(2, 0)?.textContent).toBe('20');
    });

    it('keeps the external provider through setData() and assignments, handing it the new source', () => {
      const provider = makeIndexedProvider(3);
      const g = createGrid(provider, { dataProvider: provider });
      const next = [['x', 1], ['y', 2]];
      g.setData(next as any);
      expect(g.getDataProvider()).toBe(provider);
      expect(provider.setSourceObject).toHaveBeenCalledWith(next);
      expect(g.getDataLength()).toBe(2);

      (g as any).data = [];
      expect(g.getDataProvider()).toBe(provider);
    });

    it('uses a provider passed as the data', () => {
      const provider = makeIndexedProvider(3);
      const g = createGrid(provider);
      expect(g.getDataProvider()).toBe(provider);
      expect(g.getData()).toBe(provider);
    });

    it('lets dataItemColumnValueExtractor win over provider reads', () => {
      const provider = makeIndexedProvider(3);
      const g = createGrid(provider, { dataProvider: provider, dataItemColumnValueExtractor: (item: any, column: Column) => `x:${item[column.field]}` });
      g.render();
      expect(g.getCellNode(1, 0)?.textContent).toBe('x:row 1');
      expect(provider.getValueByColObject).not.toHaveBeenCalled();
    });

    it('asks the provider whether a row is loaded', () => {
      const provider = makeIndexedProvider(4);
      provider.unloaded.add(2);
      const g = createGrid(provider, { dataProvider: provider, autoEdit: false });
      g.render();
      expect(g.getCellNode(2, 0)?.closest('.slick-row')?.classList.contains('loading')).toBe(true);
      expect(g.getCellNode(1, 0)?.closest('.slick-row')?.classList.contains('loading')).toBe(false);
      g.setActiveCell(2, 0);
      g.editActiveCell();
      expect(g.getCellEditor()).toBeFalsy();
    });

    it('does not scan the rows of a plain array for metadata', () => {
      const g = createGrid([{ id: 1 }, { id: 2 }]);
      expect((g as any).rowMetadataIndexes()).toEqual([]);
    });

    it('scans the rows of an array carrying a getItemMetadata function', () => {
      const g = createGrid(Object.assign([{ id: 1 }, { id: 2 }], { getItemMetadata: () => null }));
      expect((g as any).rowMetadataIndexes()).toEqual([0, 1]);
    });

    it('asks the provider whether it has row metadata, not the raw source', () => {
      const g = createGrid([{ id: 1 }, { id: 2 }]);
      const hasRowMetadata = vi.spyOn(g.getDataProvider(), 'hasRowMetadata').mockReturnValue(true);
      expect((g as any).rowMetadataIndexes()).toEqual([0, 1]);
      expect(hasRowMetadata).toHaveBeenCalled();
    });

    it('does not scan the rows of a base provider subclass without rowMetadata', () => {
      const g = createGrid(new RowsProvider([{ id: 1 }, { id: 2 }]));
      expect((g as any).rowMetadataIndexes()).toEqual([]);
    });

    it('scans every row for metadata, since the provider may carry some', () => {
      const provider = makeIndexedProvider(3);
      const g = createGrid(provider, { dataProvider: provider });
      expect((g as any).rowMetadataIndexes()).toEqual([0, 1, 2]);
    });
  });

  describe('providers extending SlickBaseDataProvider', () => {
    it('renders a grid bound to a subclass with only rowCount() and rowData()', () => {
      const g = createGrid(new RowsProvider(makeItems(3)));
      g.render();
      expect(g.getCellNode(1, 0)?.textContent).toBe('row 1');
    });

    it('renders a column store through getValueByColName()', () => {
      const provider = new ColumnStoreProvider(null);
      const g = createGrid(provider);
      g.render();
      expect(g.getCellNode(2, 0)?.textContent).toBe('col 2');
    });

    it('reads each rendered cell of a column store through getValueByColName()', () => {
      const provider = new ColumnStoreProvider(null);
      const getValueByColName = vi.spyOn(provider, 'getValueByColName');
      const g = createGrid(provider);
      g.render();
      expect(getValueByColName).toHaveBeenCalledWith(2, 'name');
    });

    it('reads grid.getCellValue() through getValueByColName()', () => {
      const provider = new ColumnStoreProvider(null);
      const getValueByColName = vi.spyOn(provider, 'getValueByColName');
      const g = createGrid(provider);
      expect(g.getCellValue(1, 'name')).toBe('col 1');
      expect(getValueByColName).toHaveBeenCalledWith(1, 'name');
    });
  });

  describe('row identity', () => {
    it('identifies rows by the provider key', () => {
      const provider = makeIndexedProvider(5);
      provider.rowIndexMap.reverse();
      const g = createGrid(provider, { dataProvider: provider });
      expect((g as any).getRowIdentity(0)).toBe(4);
    });

    it('resolves { key } references through the provider and follows a re-sorted view', () => {
      const provider = makeIndexedProvider(6);
      const g = createGrid(provider, { dataProvider: provider, pinning: { rows: { top: [{ key: 4 }] } } });
      const internals = g as any;
      g.render();
      expect(internals.rowDockingLayout.top.map((entry: any) => entry.index)).toEqual([4]);

      provider.rowIndexMap.reverse();
      provider.version++;
      internals.refreshRowDockingLayout(0);
      expect(internals.rowDockingLayout.top.map((entry: any) => entry.index)).toEqual([1]);
      expect(internals.resolveDockingRowIndex({ key: 99 })).toBeUndefined();
    });

    it('does not resolve { id } on an index-keyed external provider', () => {
      const provider = makeIndexedProvider(3);
      const g = createGrid(provider, { dataProvider: provider });
      expect((g as any).resolveDockingRowIndex({ id: 1 })).toBeUndefined();
    });

    it('resolves { id } on an index-keyed array by scanning its items', () => {
      const g = createGrid([{ name: 'a' }, { name: 'b', id: 'b' }]);
      expect(g.getDataProvider().rowKeyType).toBe('index');
      expect((g as any).resolveDockingRowIndex('b')).toBe(1);
      expect((g as any).resolveDockingRowIndex('zz')).toBeUndefined();
    });

    it('does not ask the source for getRowById() when its provider is index-keyed', () => {
      const dv = new SlickDataView({});
      dv.setItems(makeItems(2));
      const getRowById = vi.spyOn(dv, 'getRowById');
      const g = createGrid(dv, { dataProvider: DataProviderFactory(dv, undefined, { rowKeyType: 'index' }) as SlickDataProvider });
      expect((g as any).resolveDockingRowIndex(1)).toBe(1);
      expect((g as any).resolveDockingRowIndex({ id: 1 })).toBeUndefined();
      expect(getRowById).not.toHaveBeenCalled();
    });

    it('resolves { id } on an id-keyed provider through its keys', () => {
      const g = createGrid(makeItems(4));
      const rowIndexFromKey = vi.spyOn(g.getDataProvider(), 'rowIndexFromKey');
      expect((g as any).resolveDockingRowIndex({ id: 3 })).toBe(3);
      expect((g as any).resolveDockingRowIndex('missing')).toBeUndefined();
      expect(rowIndexFromKey).toHaveBeenCalledWith(3);
    });

    it('drops cached references when the provider key version changes', () => {
      const provider = makeIndexedProvider(3);
      const g = createGrid(provider, { dataProvider: provider });
      const internals = g as any;
      internals.refreshRowDockingLayout(0);
      internals.dockingRowIndexByReference.set('key:1', 2);
      internals.refreshRowDockingLayout(0);
      expect(internals.dockingRowIndexByReference.get('key:1')).toBe(2);
      provider.version++;
      internals.refreshRowDockingLayout(0);
      expect(internals.dockingRowIndexByReference.has('key:1')).toBe(false);
    });
  });
});
