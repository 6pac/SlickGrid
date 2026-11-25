import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Column, EditorArguments } from '../../models';
import { SlickRange, SlickRowIndexMapKeys } from '../../slick.core';
import { SlickDataView } from '../../slick.dataview';
import { TextEditor } from '../../slick.editors';
import { SlickGrid } from '../../slick.grid';
import { SlickCellExternalCopyManager } from '../slick.cellexternalcopymanager';
import { SlickCellSelectionModel } from '../slick.cellselectionmodel';

const COL_NAMES = ['name', 'code', 'note', 'tag'];

/** FlexTable-like provider: value arrays, a reversed rowIndexMap view, store indexes as keys, rowData() a copy. */
function flexProvider(rows: any[][]) {
  const store = rows;
  const provider: any = {
    dataProviderType: 'Test.FlexLike',
    rowKeyType: 'index',
    store,
    rowIndexMap: store.map((_, i) => store.length - 1 - i),
    version: 0,
    getSourceObject: () => store,
    setSourceObject: () => { },
    colIndexFromName: (name: string) => COL_NAMES.indexOf(name),
    rowCount: () => provider.rowIndexMap.length,
    rowIsLoaded: (row: number) => row >= 0 && row < provider.rowIndexMap.length,
    rowMetadata: () => null,
    rowData: (row: number) => {
      const values = store[provider.rowIndexMap[row]];
      return values ? Object.fromEntries(COL_NAMES.map((name, i) => [name, values[i]])) : undefined;
    },
    getValueByColName: (row: number, name: string) => store[provider.rowIndexMap[row]]?.[COL_NAMES.indexOf(name)],
    setValueByColName: (row: number, name: string, value: any) => {
      store[provider.rowIndexMap[row]][COL_NAMES.indexOf(name)] = value;
    },
    getValueByColObject: (row: number, column: Column) => store[provider.rowIndexMap[row]]?.[COL_NAMES.indexOf(column.field)],
    setValueByColObject: (row: number, column: Column, value: any) => {
      store[provider.rowIndexMap[row]][COL_NAMES.indexOf(column.field)] = value;
    },
    newRow: () => ({}),
    rowAdd: vi.fn((row: any) => {
      store.push(COL_NAMES.map((name) => row[name]));
      provider.rowIndexMap.push(store.length - 1);
      provider.version++;
      return provider.rowIndexMap.length - 1;
    }),
    rowsRemove: vi.fn((atIndex: number, count: number) => {
      const removed = provider.rowIndexMap.splice(atIndex, count);
      removed.sort((a: number, b: number) => b - a).forEach((i: number) => store.splice(i, 1));
      provider.version++;
    }),
  };
  const keys = new SlickRowIndexMapKeys(() => provider.rowIndexMap, () => provider.version);
  provider.rowKey = (row: number) => keys.rowKey(row);
  provider.rowIndexFromKey = (key: any) => keys.rowIndexFromKey(key);
  return provider;
}

/** An old-fork editor: unflagged, writes through grid.getDataProvider() at args.rowIndex. */
function LegacyUpperEditor(this: any, args: EditorArguments) {
  let value: any;
  this.init = () => { };
  this.destroy = () => { };
  this.focus = () => { };
  this.loadValue = () => { value = args.grid.getDataProvider().getValueByColName(args.rowIndex!, args.column.field); };
  this.serializeValue = () => `<${value}>`;
  this.applyValue = (state: any) => args.grid.getDataProvider().setValueByColName(args.rowIndex!, args.column.field, String(state).toUpperCase());
  this.isValueChanged = () => true;
  this.validate = () => ({ valid: true, msg: null });
}

/** A modern item-convention editor, declared. */
class ItemEditor {
  static usesDataProvider = false;
  value: any;
  constructor(public args: EditorArguments) { }
  init() { }
  destroy() { }
  focus() { }
  loadValue(item: any) { this.value = item[this.args.column.field]; }
  serializeValue() { return `[${this.value}]`; }
  applyValue(item: any, state: any) { item[this.args.column.field] = `item:${state}`; }
  isValueChanged() { return true; }
  validate() { return { valid: true, msg: null }; }
}

const flexColumns: Column[] = [
  { id: 'name', field: 'name', name: 'Name' },
  { id: 'code', field: 'code', name: 'Code', editor: TextEditor as any },
  { id: 'note', field: 'note', name: 'Note', editor: LegacyUpperEditor as any },
  { id: 'tag', field: 'tag', name: 'Tag', editor: ItemEditor as any },
];

describe('SlickCellExternalCopyManager with data providers', () => {
  let grid: SlickGrid<any, Column> | undefined;
  let container: HTMLDivElement;

  afterEach(() => {
    grid?.destroy(true);
    grid = undefined;
    container?.remove();
  });

  const setup = (data: any, columns: Column[], gridOptions: any = {}, copyOptions: any = {}) => {
    container = document.createElement('div');
    document.body.appendChild(container);
    grid = new SlickGrid(container, data, columns.map((c) => ({ ...c })), {
      enableCellNavigation: true, editable: true, devMode: { containerClientWidth: 900 }, ...gridOptions,
    });
    grid.setSelectionModel(new SlickCellSelectionModel());
    let clipboard = '';
    const plugin = new SlickCellExternalCopyManager({
      clipboardWriteOverride: (text: string) => { clipboard = text; },
      clipboardReadOverride: () => clipboard,
      ...copyOptions,
    });
    grid.registerPlugin(plugin);
    return {
      grid,
      plugin,
      copy: async (range: SlickRange) => {
        grid!.getSelectionModel()!.setSelectedRanges([range]);
        await (plugin as any).handleKeyDown({ key: 'c', ctrlKey: true, preventDefault: () => { } });
        return clipboard;
      },
      paste: async (text: string, row: number, cell: number) => {
        clipboard = text;
        grid!.getSelectionModel()!.setSelectedRanges([new SlickRange(row, cell, row, cell)]);
        await (plugin as any).handleKeyDown({ key: 'v', ctrlKey: true, preventDefault: () => { } });
      },
    };
  };

  it('copies an index-keyed provider through each column convention', async () => {
    const provider = flexProvider([['a', 'c0', 'n0', 't0'], ['b', 'c1', 'n1', 't1'], ['c', 'c2', 'n2', 't2']]);
    const { copy } = setup(provider, flexColumns, { dataProvider: provider, defaultEditorApi: 'dp' });

    const text = await copy(new SlickRange(0, 0, 1, 3));
    expect(text).toBe('c\tc2\t<n2>\t[t2]\r\nb\tc1\t<n1>\t[t1]\r\n');
  });

  it('pastes into the store rows behind the view rows, and undo restores them', async () => {
    const provider = flexProvider([['a', 'c0', 'n0', 't0'], ['b', 'c1', 'n1', 't1'], ['c', 'c2', 'n2', 't2']]);
    let command: any;
    const { grid: g, paste } = setup(provider, flexColumns, { dataProvider: provider, defaultEditorApi: 'dp' }, {
      clipboardCommandHandler: (clipCommand: any) => { command = clipCommand; clipCommand.execute(); },
    });
    const onCellChange = vi.fn();
    g.onCellChange.subscribe((_e, args) => onCellChange(args));

    await paste('X\tY\tz\tw', 1, 0);

    expect(provider.store[1]).toEqual(['X', 'Y', 'Z', 't1']);
    expect(g.getCellNode(1, 0)?.textContent).toBe('X');
    expect(onCellChange).toHaveBeenCalledWith(expect.objectContaining({ row: 1, cell: 0, provider }));
    // the item is re-read after each write, since rowData() is a copy; the item-convention editor's write to its copy is lost
    expect(onCellChange).toHaveBeenLastCalledWith(expect.objectContaining({ row: 1, cell: 3, item: { name: 'X', code: 'Y', note: 'Z', tag: 't1' } }));
    expect(onCellChange).toHaveBeenCalledTimes(4);

    command.undo();
    expect(provider.store[1]).toEqual(['b', 'c1', 'N1', 't1']);
  });

  it('pastes one value into every cell of a selected range', async () => {
    const provider = flexProvider([['a', 'c0', 'n0', 't0'], ['b', 'c1', 'n1', 't1']]);
    const { grid: g, plugin } = setup(provider, flexColumns.slice(0, 2), { dataProvider: provider }, { clipboardReadOverride: () => 'same' });

    g.getSelectionModel()!.setSelectedRanges([new SlickRange(0, 0, 1, 1)]);
    await (plugin as any).handleKeyDown({ key: 'v', ctrlKey: true, preventDefault: () => { } });
    expect(provider.store).toEqual([['same', 'same', 'n0', 't0'], ['same', 'same', 'n1', 't1']]);
  });

  it('adds provider rows for an overflowing paste and removes them on undo', async () => {
    const provider = flexProvider([['a', 'c0', 'n0', 't0']]);
    let command: any;
    const newRowCreator = vi.fn();
    const { paste } = setup(provider, flexColumns.slice(0, 2), { dataProvider: provider }, {
      newRowCreator,
      clipboardCommandHandler: (clipCommand: any) => { command = clipCommand; clipCommand.execute(); },
    });

    await paste('r1\nr2\nr3', 0, 0);
    expect(provider.rowAdd).toHaveBeenCalledTimes(2);
    expect(provider.store.map((values: any[]) => values[0])).toEqual(['r1', 'r2', 'r3']);

    command.undo();
    expect(provider.rowsRemove).toHaveBeenCalledWith(1, 2);
    expect(provider.store.map((values: any[]) => values[0])).toEqual(['a']);
  });

  it('pastes onto the live items of a plain array as before, including through DataProvider-convention editors', async () => {
    const items = [{ id: 0, name: 'a', code: 'c0' }, { id: 1, name: 'b', code: 'c1' }];
    const columns: Column[] = [{ id: 'name', field: 'name', name: 'Name' }, { id: 'code', field: 'code', name: 'Code', editor: TextEditor as any }];
    const { grid: g, paste } = setup(items, columns);
    const setValue = vi.spyOn(g.getDataProvider(), 'setValueByColName');

    await paste('N\tC', 1, 0);
    expect(items[1]).toEqual({ id: 1, name: 'N', code: 'C' });
    expect(setValue).not.toHaveBeenCalled();
  });

  it('does not refresh a DataView per pasted cell', async () => {
    const dataView = new SlickDataView({ inlineFilters: false });
    dataView.setItems([{ id: 0, name: 'a', code: 'c0' }, { id: 1, name: 'b', code: 'c1' }]);
    const columns: Column[] = [{ id: 'name', field: 'name', name: 'Name' }, { id: 'code', field: 'code', name: 'Code', editor: TextEditor as any }];
    const { paste } = setup(dataView, columns);
    const updateItem = vi.spyOn(dataView, 'updateItem');

    await paste('N\tC', 0, 0);
    expect(dataView.getItem(0)).toEqual({ id: 0, name: 'N', code: 'C' });
    expect(updateItem).not.toHaveBeenCalled();
  });

  it('keeps the item path when setDataItemValueForColumn is called without a row', () => {
    const provider = flexProvider([['a', 'c0', 'n0', 't0']]);
    const { plugin } = setup(provider, flexColumns, { dataProvider: provider });
    const item: any = { name: 'x', code: 'y' };

    (plugin as any).setDataItemValueForColumn(item, { id: 'code', field: 'code', editor: TextEditor }, 'pasted');
    (plugin as any).setDataItemValueForColumn(item, { id: 'name', field: 'name' }, 'plain');
    expect(item).toEqual({ name: 'plain', code: 'pasted' });
    expect(provider.store[0]).toEqual(['a', 'c0', 'n0', 't0']);
  });
});
