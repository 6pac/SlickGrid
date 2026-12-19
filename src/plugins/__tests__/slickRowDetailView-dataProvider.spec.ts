/**
 * Row Detail on an index-keyed, FlexTable-like data provider: value arrays behind a view map, store indexes as
 * row keys and a fresh rowData() copy on every call, so rows have neither an id nor a stable item object.
 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Column } from '../../models';
import { SlickRowIndexMapKeys } from '../../slick.core';
import { SlickGrid } from '../../slick.grid';
import { SlickRowDetailView } from '../slick.rowdetailview';

const COL_NAMES = ['name', 'code'];
const ROW_HEIGHT = 25;

/** View rows show the store in reverse; `reverse()` is a sort, `removeStoreRow()` a hard delete that renumbers the keys. */
function flexLikeProvider(count: number) {
  const provider: any = {
    dataProviderType: 'Flex.',
    rowKeyType: 'index',
    store: Array.from({ length: count }, (_, i) => [`Name ${i}`, `code${i}`]),
    version: 0,
    colIndexFromName: (name: string) => (COL_NAMES.indexOf(name) < 0 ? undefined : COL_NAMES.indexOf(name)),
    setSourceObject: () => { },
    getSourceObject: () => provider.store,
    rowCount: () => provider.rowIndexMap.length,
    rowIsLoaded: (row: number) => row >= 0 && row < provider.rowIndexMap.length,
    rowMetadata: () => null,
    storeRow: (row: number) => provider.store[provider.rowIndexMap[row]],
    rowData: (row: number) => {
      const values = provider.storeRow(row);
      return values ? Object.fromEntries(COL_NAMES.map((name, i) => [name, values[i]])) : undefined;
    },
    getValueByColName: (row: number, name: string) => provider.storeRow(row)?.[COL_NAMES.indexOf(name)],
    setValueByColName: () => { },
    getValueByColObject: (row: number, column: Column) => provider.storeRow(row)?.[(column as any).viewColIndex],
    setValueByColObject: () => { },
    reverse: () => { provider.rowIndexMap = provider.rowIndexMap.slice().reverse(); },
    removeStoreRow: (index: number) => {
      provider.store.splice(index, 1);
      provider.rowIndexMap = provider.store.map((_: unknown, i: number) => provider.store.length - 1 - i);
      provider.version++;
    },
  };
  provider.rowIndexMap = provider.store.map((_: unknown, i: number) => count - 1 - i);
  const keys = new SlickRowIndexMapKeys(() => provider.rowIndexMap, () => provider.version);
  provider.rowKey = (row: number) => keys.rowKey(row);
  provider.rowIndexFromKey = (key: any) => keys.rowIndexFromKey(key);
  provider.keyVersion = () => keys.keyVersion();
  return provider;
}

describe('SlickRowDetailView on an index-keyed data provider', () => {
  let grid: SlickGrid<any, Column>;
  let container: HTMLDivElement;

  afterEach(() => {
    grid?.destroy(true);
    container?.remove();
  });

  const setup = () => {
    container = document.createElement('div');
    container.style.width = '600px';
    container.style.height = '400px';
    document.body.appendChild(container);
    const provider = flexLikeProvider(20);
    const plugin = new SlickRowDetailView({
      panelRows: 2,
      process: (item: any) => plugin.onAsyncResponse.notify({ item, detailView: `<div class="detail">${item.name}</div>` }),
    });
    const columns: Column[] = [
      plugin.getColumnDefinition(),
      { id: 'name', field: 'name', name: 'Name', width: 150 },
      { id: 'code', field: 'code', name: 'Code', width: 150 },
    ];
    grid = new SlickGrid(container, provider, columns, {
      enableCellNavigation: true,
      rowHeight: ROW_HEIGHT,
      devMode: { containerClientWidth: 600 },
      errorCallback: vi.fn(),
    });
    grid.registerPlugin(plugin);
    grid.render();
    return { provider, plugin };
  };

  const clickToggle = (row: number) => {
    const toggle = grid.getCellNode(row, 0)?.querySelector('.detailView-toggle') as HTMLElement;
    toggle.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
  };

  const refreshAfterDataChange = () => {
    grid.invalidateAllRows();
    grid.updateRowCount();
    grid.render();
  };

  const panelText = (row: number) => grid.getRowCache()[row]?.rowNode?.[0].querySelector('.slick-row-detail-container')?.textContent ?? null;

  it('expands the clicked row', () => {
    setup();

    clickToggle(0);

    expect(grid.getRowHeight(0)).toBeGreaterThan(ROW_HEIGHT);
    expect(panelText(0)).toBe('Name 19');
  });

  it('reports the expanded row through isExpanded() and getExpandedRows()', () => {
    const { plugin } = setup();

    clickToggle(0);

    expect(plugin.getExpandedRows().map((item) => item.name)).toEqual(['Name 19']);
    expect(plugin.isExpanded(plugin.getExpandedRows()[0])).toBe(true);
    expect(plugin.isExpanded(19)).toBe(true);
  });

  it('keeps the detail on its row through a provider sort', () => {
    const { provider } = setup();
    clickToggle(0);

    provider.reverse();
    refreshAfterDataChange();

    expect(grid.getRowHeight(0)).toBe(ROW_HEIGHT);
    expect(grid.getRowHeight(19)).toBeGreaterThan(ROW_HEIGHT);
  });

  it('mounts the panel in the new view row of its key after a sort', () => {
    const { provider } = setup();
    clickToggle(0);

    provider.reverse();
    refreshAfterDataChange();
    grid.scrollRowToTop(19);
    grid.render();

    expect(panelText(19)).toBe('Name 19');
    expect(panelText(0)).toBeNull();
  });

  it('collapses an item handed out by getExpandedRows()', () => {
    const { plugin } = setup();
    clickToggle(0);
    expect(plugin.getExpandedRows()).toHaveLength(1);

    plugin.collapseDetailView(plugin.getExpandedRows()[0]);

    expect(plugin.getExpandedRows()).toEqual([]);
    expect(grid.getRowHeight(0)).toBe(ROW_HEIGHT);
  });

  it('collapses the row again on a second click', () => {
    const { plugin } = setup();
    clickToggle(0);
    expect(plugin.getExpandedRows()).toHaveLength(1);

    clickToggle(0);

    expect(plugin.getExpandedRows()).toEqual([]);
    expect(grid.getRowHeight(0)).toBe(ROW_HEIGHT);
  });

  it('drops the details when a hard delete renumbers the keys', () => {
    const { provider, plugin } = setup();
    clickToggle(1);
    expect(plugin.getExpandedRows()).toHaveLength(1);

    provider.removeStoreRow(0);
    refreshAfterDataChange();

    expect(plugin.getExpandedRows()).toEqual([]);
    expect(grid.getRowHeight(1)).toBe(ROW_HEIGHT);
    expect(panelText(1)).toBeNull();
  });
});
