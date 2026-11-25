import { afterEach, describe, expect, it } from 'vitest';
import type { Column } from '../../models';
import { SlickEvent, SlickEventData, SlickRowIndexMapKeys, SlickRowKeySelection } from '../../slick.core';
import { SlickDataView } from '../../slick.dataview';
import { SlickGrid } from '../../slick.grid';
import { SlickCheckboxSelectColumn } from '../slick.checkboxselectcolumn';
import { SlickRowSelectionModel } from '../slick.rowselectionmodel';

/** FlexTable-like provider: value arrays, a rowIndexMap view, store indexes as keys, DataView-style change events. */
function flexProvider(count: number) {
  const store = Array.from({ length: count }, (_, i) => [`row ${i}`, i % 2 === 0]);
  const provider: any = {
    dataProviderType: 'Flex.',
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
      return values ? { name: values[0], even: values[1] } : undefined;
    },
    getValueByColName: (row: number, name: string) => provider.rowData(row)?.[name],
    getValueByColObject: (row: number, column: Column) => provider.rowData(row)?.[column.field],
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

describe('SlickCheckboxSelectColumn with data providers', () => {
  let grid: SlickGrid<any, Column> | undefined;
  let container: HTMLDivElement;

  afterEach(() => {
    grid?.destroy(true);
    grid = undefined;
    container?.remove();
  });

  const setup = (data: any, gridOptions: any = {}, pluginOptions: any = {}) => {
    container = document.createElement('div');
    container.style.height = '300px';
    document.body.appendChild(container);
    const plugin = new SlickCheckboxSelectColumn({ hideInFilterHeaderRow: true, ...pluginOptions });
    const columns: Column[] = [plugin.getColumnDefinition() as Column, { id: 'name', field: 'name', name: 'Name' }];
    grid = new SlickGrid(container, data, columns, { enableCellNavigation: true, devMode: { containerClientWidth: 800 }, ...gridOptions });
    grid.setSelectionModel(new SlickRowSelectionModel({ selectActiveRow: false }));
    grid.registerPlugin(plugin);
    grid.render();
    const headerClick = (checked: boolean) => {
      const target = document.createElement('input');
      target.type = 'checkbox';
      target.checked = checked;
      const event = new SlickEventData(new Event('click'));
      Object.defineProperty(event, 'target', { value: target });
      grid!.onHeaderClick.notify({ column: grid!.getColumns()[0], node: target, grid: grid! } as any, event, grid);
    };
    const cellClick = (row: number) => {
      const event = new SlickEventData(new Event('click'));
      Object.defineProperty(event, 'target', { value: grid!.getCellNode(row, 0)!.querySelector('input') });
      grid!.onClick.notify({ row, cell: 0, grid: grid! }, event, grid);
    };
    return { grid, plugin, headerClick, cellClick };
  };

  it('does not treat an index-keyed provider as a DataView, and selects rows by click and select all', () => {
    const provider = flexProvider(4);
    const { grid: g, plugin, headerClick, cellClick } = setup(provider, { dataProvider: provider, multiSelect: true }, { applySelectOnAllPages: true });
    expect((plugin as any)._isUsingDataView).toBe(false);

    cellClick(2);
    expect(g.getSelectedRows()).toEqual([2]);
    expect(g.getCellNode(2, 0)!.querySelector('input')!.checked).toBe(true);

    headerClick(true);
    expect(g.getSelectedRows().sort()).toEqual([0, 1, 2, 3]);
    headerClick(false);
    expect(g.getSelectedRows()).toEqual([]);
  });

  it('honours selectableOverride with provider rows', () => {
    const provider = flexProvider(4);
    const { grid: g, headerClick } = setup(provider, { dataProvider: provider, multiSelect: true }, {
      selectableOverride: (_row: number, item: any) => item.even,
    });

    headerClick(true);
    expect(g.getSelectedRows().sort()).toEqual([0, 2]);
  });

  it('passes the view row to a row-based selectableOverride when the selection changes', () => {
    const provider = flexProvider(4);
    const { grid: g } = setup(provider, { dataProvider: provider, multiSelect: true }, {
      selectableOverride: (row: number) => row !== 0,
    });

    g.setSelectedRows([1, 2]);
    expect(g.getSelectedRows().sort()).toEqual([1, 2]);
    g.setSelectedRows([0, 3]);
    expect(g.getSelectedRows()).toEqual([3]);
  });

  it('keeps checked rows on their data through a provider sort with SlickRowKeySelection', () => {
    const provider = flexProvider(5);
    const { grid: g, cellClick } = setup(provider, { dataProvider: provider, multiSelect: true });
    const selection = new SlickRowKeySelection(g);

    cellClick(0);
    cellClick(1);
    provider.reverse();
    g.invalidate();

    expect(selection.getSelectedKeys().sort()).toEqual([0, 1]);
    expect(g.getSelectedRows().sort()).toEqual([3, 4]);
    expect(g.getCellNode(4, 0)!.querySelector('input')!.checked).toBe(true);
    expect(g.getCellNode(0, 0)!.querySelector('input')!.checked).toBe(false);
    selection.destroy();
  });

  it('still uses the DataView selected-ids path on a DataView', () => {
    const dataView = new SlickDataView({ inlineFilters: false });
    dataView.setItems(Array.from({ length: 3 }, (_, i) => ({ id: i, name: `row ${i}` })));
    const { plugin } = setup(dataView, {}, { applySelectOnAllPages: true });
    expect((plugin as any)._isUsingDataView).toBe(true);
  });
});
