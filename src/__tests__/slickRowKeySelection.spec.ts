import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Column } from '../models';
import { SlickEvent, SlickRowIndexMapKeys, SlickRowKeySelection } from '../slick.core';
import { SlickDataView } from '../slick.dataview';
import { SlickGrid } from '../slick.grid';
import { SlickRowSelectionModel } from '../plugins/slick.rowselectionmodel';

const COL_NAMES = ['name', 'size'];

/** FlexTable-like provider: value arrays, a rowIndexMap view, store indexes as keys, DataView-style change events. */
function flexProvider(count: number) {
  const store = Array.from({ length: count }, (_, i) => [`row ${i}`, i]);
  const provider: any = {
    dataProviderType: 'Test.FlexLike',
    rowKeyType: 'index',
    store,
    rowIndexMap: store.map((_, i) => i),
    version: 0,
    onRowsChanged: new SlickEvent(),
    onRowCountChanged: new SlickEvent(),
    getSourceObject: () => store,
    setSourceObject: () => { },
    rowCount: () => provider.rowIndexMap.length,
    rowIsLoaded: (row: number) => row >= 0 && row < provider.rowIndexMap.length,
    rowMetadata: () => null,
    rowData: (row: number) => {
      const values = store[provider.rowIndexMap[row]];
      return values ? { name: values[0], size: values[1] } : undefined;
    },
    getValueByColName: (row: number, name: string) => store[provider.rowIndexMap[row]]?.[COL_NAMES.indexOf(name)],
    getValueByColObject: (row: number, column: Column) => store[provider.rowIndexMap[row]]?.[COL_NAMES.indexOf(column.field)],
    filter: (fn: (values: any[]) => boolean) => {
      provider.rowIndexMap = store.map((_, i) => i).filter((i) => fn(store[i]));
      provider.version++;
      provider.onRowCountChanged.notify({});
      provider.onRowsChanged.notify({});
    },
    reverse: () => {
      provider.rowIndexMap = provider.rowIndexMap.slice().reverse();
      provider.version++;
      provider.onRowsChanged.notify({});
    },
  };
  const keys = new SlickRowIndexMapKeys(() => provider.rowIndexMap, () => provider.version);
  provider.rowKey = (row: number) => keys.rowKey(row);
  provider.rowIndexFromKey = (key: any) => keys.rowIndexFromKey(key);
  return provider;
}

describe('SlickRowKeySelection', () => {
  let grid: SlickGrid<any, Column> | undefined;
  let container: HTMLDivElement;
  let selection: SlickRowKeySelection | undefined;

  afterEach(() => {
    selection?.destroy();
    selection = undefined;
    grid?.destroy(true);
    grid = undefined;
    container?.remove();
  });

  const createGrid = (data: any, options: any = {}) => {
    container = document.createElement('div');
    document.body.appendChild(container);
    grid = new SlickGrid(container, data, [{ id: 'name', field: 'name', name: 'Name' }], { enableCellNavigation: true, devMode: { containerClientWidth: 800 }, ...options });
    grid.setSelectionModel(new SlickRowSelectionModel());
    return grid;
  };

  it('keeps an index-keyed selection on the same data rows through sort and filter', () => {
    const provider = flexProvider(6);
    const g = createGrid(provider, { dataProvider: provider });
    selection = new SlickRowKeySelection(g);
    const changed = vi.fn();
    selection.onSelectedRowKeysChanged.subscribe((_e, args) => changed(args));

    g.setSelectedRows([1, 4]);
    expect(selection.getSelectedKeys()).toEqual([1, 4]);
    expect(changed).toHaveBeenLastCalledWith(expect.objectContaining({ keys: [1, 4], rows: [1, 4] }));

    provider.reverse();
    expect(g.getSelectedRows().sort()).toEqual([1, 4]);
    expect(g.getSelectedRows().map((row: number) => provider.rowKey(row)).sort()).toEqual([1, 4]);

    provider.filter((values: any[]) => values[1] !== 4);
    expect(selection.getSelectedKeys()).toEqual([1]);
    expect(g.getSelectedRows().map((row: number) => provider.rowKey(row))).toEqual([1]);
    expect(changed).toHaveBeenLastCalledWith(expect.objectContaining({ keys: [1] }));
  });

  it('preserves hidden selected keys when asked, and restores them when they reappear', () => {
    const provider = flexProvider(6);
    const g = createGrid(provider, { dataProvider: provider, multiSelect: true });
    selection = new SlickRowKeySelection(g, { preserveHidden: true, preserveHiddenOnSelectionChange: true });

    g.setSelectedRows([2, 3]);
    provider.filter((values: any[]) => values[1] !== 3);
    expect(selection.getSelectedKeys()).toEqual([2, 3]);
    expect(g.getSelectedRows()).toEqual([2]);

    g.setSelectedRows([2, 0]);
    expect(selection.getSelectedKeys().sort()).toEqual([0, 2, 3]);

    provider.filter(() => true);
    expect(g.getSelectedRows().sort()).toEqual([0, 2, 3]);
  });

  it('drops hidden keys on a user selection change without preserveHiddenOnSelectionChange', () => {
    const provider = flexProvider(4);
    const g = createGrid(provider, { dataProvider: provider, multiSelect: true });
    selection = new SlickRowKeySelection(g, { preserveHidden: true });

    g.setSelectedRows([1, 2]);
    provider.filter((values: any[]) => values[1] !== 2);
    g.setSelectedRows([0]);
    expect(selection.getSelectedKeys()).toEqual([0]);
  });

  it('selects by key with setSelectedKeys(), and refresh() re-selects after an untracked change', () => {
    const provider = flexProvider(5);
    provider.onRowsChanged = undefined;
    provider.onRowCountChanged = undefined;
    const g = createGrid(provider, { dataProvider: provider });
    selection = new SlickRowKeySelection(g);
    const changed = vi.fn();
    selection.onSelectedRowKeysChanged.subscribe((_e, args) => changed(args));

    selection.setSelectedKeys([3, 3, 99]);
    expect(g.getSelectedRows()).toEqual([3]);
    expect(selection.getSelectedKeys()).toEqual([3]);
    expect(changed).toHaveBeenCalledTimes(1);

    provider.rowIndexMap.reverse();
    provider.version++;
    selection.refresh();
    expect(g.getSelectedRows()).toEqual([1]);
    expect(changed).toHaveBeenCalledTimes(1);
  });

  it('works on a DataView by id, through its own change events', () => {
    const dataView = new SlickDataView({ inlineFilters: false });
    dataView.setItems(Array.from({ length: 5 }, (_, i) => ({ id: `k${i}`, name: `row ${i}` })));
    const g = createGrid(dataView);
    dataView.onRowCountChanged.subscribe(() => { g.updateRowCount(); g.render(); });
    selection = new SlickRowKeySelection(g);

    g.setSelectedRows([0, 3]);
    expect(selection.getSelectedKeys()).toEqual(['k0', 'k3']);
    dataView.setFilter((item: any) => item.id !== 'k0');
    dataView.refresh();
    expect(selection.getSelectedKeys()).toEqual(['k3']);
    expect(g.getSelectedRows()).toEqual([dataView.getRowById('k3')]);
  });

  it('ignores a refresh() from inside its own grid selection update', () => {
    const provider = flexProvider(4);
    const g = createGrid(provider, { dataProvider: provider });
    selection = new SlickRowKeySelection(g);
    g.setSelectedRows([1]);
    const nested = vi.fn(() => selection!.refresh());
    g.onSelectedRowsChanged.subscribe(nested);

    provider.reverse();
    expect(nested).toHaveBeenCalled();
    expect(g.getSelectedRows()).toEqual([2]);
  });

  it('stops tracking after destroy()', () => {
    const provider = flexProvider(3);
    const g = createGrid(provider, { dataProvider: provider });
    selection = new SlickRowKeySelection(g);
    selection.destroy();
    g.setSelectedRows([2]);
    expect(selection.getSelectedKeys()).toEqual([]);
  });
});
