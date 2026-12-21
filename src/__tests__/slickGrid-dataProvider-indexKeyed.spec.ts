/**
 * The grid bound to an index-addressed, index-keyed data provider (FlexTable-like): rows are value
 * arrays reached by `viewColIndex`, the view is a `rowIndexMap` over the stored rows, and row keys
 * are store indexes (`SlickRowIndexMapKeys`).
 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Column, GridOption } from '../models';
import { SlickGrid } from '../slick.grid';
import { SlickRowIndexMapKeys } from '../slick.core';
import { TextEditor } from '../slick.editors';

const COL_NAMES = ['name', 'size', 'group'];
const ROWS = 200;

type StoreRow = [string, number, string];

const makeStore = (count: number): StoreRow[] =>
  Array.from({ length: count }, (_, i) => [`row ${i}`, (i * 37) % 101, i % 3 === 0 ? 'A' : 'B']);

class FlexLikeProvider {
  dataProviderType = 'Test.FlexLike';
  rowKeyType = 'index' as const;
  rowIndexMap: number[];
  version = 0;
  unloaded = new Set<number>();
  keys: SlickRowIndexMapKeys;

  constructor(public store: StoreRow[]) {
    this.rowIndexMap = store.map((_, i) => i);
    this.keys = new SlickRowIndexMapKeys(() => this.rowIndexMap, () => this.version);
  }

  colIndexFromName(name: string) {
    const index = COL_NAMES.indexOf(name);
    return index < 0 ? undefined : index;
  }
  setSourceObject(store: StoreRow[]) {
    this.store = store;
    this.rowIndexMap = store.map((_, i) => i);
    this.version++;
  }
  getSourceObject() { return this.store; }
  rowCount() { return this.rowIndexMap.length; }
  rowIsLoaded(row: number) { return row >= 0 && row < this.rowIndexMap.length && !this.unloaded.has(this.rowIndexMap[row]); }
  rowMetadata() { return null; }
  rowData(row: number) {
    if (!this.rowIsLoaded(row)) {
      return undefined;
    }
    const values = this.store[this.rowIndexMap[row]];
    return Object.fromEntries(COL_NAMES.map((name, i) => [name, values[i]]));
  }
  getValueByColObject(row: number, column: Column) { return this.store[this.rowIndexMap[row]][column.viewColIndex!]; }
  getValueByColName(row: number, name: string) { return this.store[this.rowIndexMap[row]][COL_NAMES.indexOf(name)]; }
  rowKey(row: number) { return this.keys.rowKey(row); }
  rowIndexFromKey(key: number | string) { return this.keys.rowIndexFromKey(key); }
  keyVersion() { return this.keys.keyVersion(); }

  sortBy(colIndex: number, asc: boolean) {
    const store = this.store;
    this.rowIndexMap.sort((a, b) => {
      const diff = store[a][colIndex] < store[b][colIndex] ? -1 : store[a][colIndex] > store[b][colIndex] ? 1 : a - b;
      return asc ? diff : -diff;
    });
    this.version++;
  }
  filterBy(fn: (values: StoreRow) => boolean) {
    this.rowIndexMap = this.store.map((_, i) => i).filter((i) => fn(this.store[i]));
    this.version++;
  }
}

const columns: Column[] = [
  { id: 'name', name: 'Name', field: 'name', width: 160, editor: TextEditor as any },
  { id: 'size', name: 'Size', field: 'size', width: 100, editor: TextEditor as any, formatter: (_row: number, _cell: number, value: unknown) => `size:${value}` },
  { id: 'group', name: 'Group', field: 'group', width: 100, editor: TextEditor as any },
];

describe('SlickGrid with an index-keyed data provider', () => {
  let grids: SlickGrid<any, Column>[] = [];
  let containers: HTMLDivElement[] = [];

  afterEach(() => {
    grids.forEach((grid) => grid.destroy(true));
    containers.forEach((container) => container.remove());
    grids = [];
    containers = [];
  });

  const createGrid = (provider: FlexLikeProvider, options: GridOption = {}): SlickGrid<any, Column> => {
    const container = document.createElement('div');
    container.style.width = '500px';
    container.style.height = '250px';
    document.body.appendChild(container);
    containers.push(container);
    const grid = new SlickGrid(container, provider as any, columns.map((column) => ({ ...column })), {
      enableCellNavigation: true,
      editable: true,
      autoEdit: false,
      rowHeight: 25,
      devMode: { containerClientWidth: 500 },
      errorCallback: vi.fn(),
      ...options,
    });
    grids.push(grid);
    grid.render();
    return grid;
  };

  const createExternalGrid = (options: GridOption = {}) => {
    const provider = new FlexLikeProvider(makeStore(ROWS));
    const grid = createGrid(provider, { dataProvider: provider as any, ...options });
    return { provider, grid };
  };

  const createPinnedGrid = () => createExternalGrid({ pinning: { rows: { top: [{ key: 7 }] } } });

  const text = (grid: SlickGrid<any, Column>, row: number, cell: number) => grid.getCellNode(row, cell)?.textContent ?? null;

  const pinnedTopIndexes = (grid: SlickGrid<any, Column>) => {
    grid.render();
    return (grid as any).rowDockingLayout.top.map((entry: { index: number }) => entry.index);
  };

  /** jsdom has no layout: give the vertical scroll owner the extent a browser would measure so scrolling clamps like it does there. */
  const stubVerticalScroll = (grid: SlickGrid<any, Column>) => {
    const internals = grid as any;
    const scroller = internals._viewportScrollContainerY as HTMLElement;
    Object.defineProperty(scroller, 'clientHeight', { configurable: true, get: () => internals.viewportH });
    Object.defineProperty(scroller, 'scrollHeight', { configurable: true, get: () => internals.h });
  };

  describe('reading through the provider', () => {
    it('reports the provider rowCount as the data length', () => {
      const { grid } = createExternalGrid();

      expect(grid.getDataLength()).toBe(ROWS);
    });

    it('sets aria-rowcount from the provider rowCount', () => {
      const { grid } = createExternalGrid();

      expect(grid.getContainerNode().getAttribute('aria-rowcount')).toBe(String(ROWS + 1));
    });

    it('passes the provider value to a column formatter', () => {
      const { grid } = createExternalGrid();

      expect(text(grid, 1, 1)).toBe('size:37');
    });

    it('reads getCellValue() through the provider by column name', () => {
      const { grid } = createExternalGrid();

      expect(grid.getCellValue(2, 'group')).toBe('B');
    });

    it('renders scrolled-to rows from the provider', () => {
      const { grid } = createExternalGrid();
      stubVerticalScroll(grid);

      grid.scrollRowToTop(150);
      grid.render();

      expect(text(grid, 150, 0)).toBe('row 150');
    });
  });

  describe('a { key }-pinned row', () => {
    it('follows its key to the new view row after a sort', () => {
      const { provider, grid } = createPinnedGrid();

      provider.sortBy(1, true);
      grid.invalidate();
      const keyRow = provider.rowIndexFromKey(7);

      expect(keyRow).not.toBe(7);
      expect(pinnedTopIndexes(grid)).toEqual([keyRow]);
    });

    it('still shows its store row after a sort', () => {
      const { provider, grid } = createPinnedGrid();

      provider.sortBy(1, true);
      grid.invalidate();
      const keyRow = provider.rowIndexFromKey(7)!;
      pinnedTopIndexes(grid);

      expect(text(grid, keyRow, 0)).toBe('row 7');
    });

    it('follows its key after a sort and then a filter', () => {
      const { provider, grid } = createPinnedGrid();

      provider.sortBy(1, true);
      grid.invalidate();
      provider.filterBy((values) => values[2] === 'B');
      grid.invalidate();

      expect(pinnedTopIndexes(grid)).toEqual([provider.rowIndexFromKey(7)]);
    });

    it('still shows its store row after a sort and then a filter', () => {
      const { provider, grid } = createPinnedGrid();

      provider.sortBy(1, true);
      grid.invalidate();
      provider.filterBy((values) => values[2] === 'B');
      grid.invalidate();
      const keyRow = provider.rowIndexFromKey(7)!;
      pinnedTopIndexes(grid);

      expect(text(grid, keyRow, 0)).toBe('row 7');
    });

    it('unpins when a filter removes its key', () => {
      const { provider, grid } = createPinnedGrid();

      provider.filterBy((values) => values[2] === 'A');
      grid.invalidate();

      expect(pinnedTopIndexes(grid)).toEqual([]);
    });

    it('re-pins its key when the filter is cleared', () => {
      const { provider, grid } = createPinnedGrid();

      provider.filterBy((values) => values[2] === 'A');
      grid.invalidate();
      pinnedTopIndexes(grid);
      provider.filterBy(() => true);
      grid.invalidate();

      expect(pinnedTopIndexes(grid)).toEqual([provider.rowIndexFromKey(7)]);
    });
  });

  describe('loading rows', () => {
    it('renders no values in a row the provider has not loaded', () => {
      const { provider, grid } = createExternalGrid();

      provider.unloaded.add(3);
      grid.invalidateRows([3]);
      grid.render();

      expect(text(grid, 3, 0)).toBe('');
    });
  });

  describe('editing', () => {
    it('passes the external provider to allowEditFn', () => {
      const allowEditFn = vi.fn((_row: number, cell: number) => cell !== 2);
      const { provider, grid } = createExternalGrid({ allowEditFn });

      grid.setActiveCell(4, 2);
      grid.editActiveCell();

      expect(allowEditFn).toHaveBeenLastCalledWith(4, 2, grid, provider);
    });

    it('passes the external provider in onBeforeEditCell', () => {
      const { provider, grid } = createExternalGrid();
      const onBeforeEditCell = vi.fn();
      grid.onBeforeEditCell.subscribe(onBeforeEditCell);

      grid.setActiveCell(4, 0);
      grid.editActiveCell();

      expect(onBeforeEditCell).toHaveBeenCalled();
      expect(onBeforeEditCell.mock.lastCall![1].provider).toBe(provider);
    });
  });

  describe('new data', () => {
    it('renders the source setData() hands to the external provider', () => {
      const { grid } = createExternalGrid();

      grid.setData(makeStore(5) as any);
      grid.render();

      expect(text(grid, 4, 0)).toBe('row 4');
    });

    it('renders through a provider passed as the data, with no options.dataProvider', () => {
      const provider = new FlexLikeProvider(makeStore(20));
      const grid = createGrid(provider);

      expect(text(grid, 5, 1)).toBe(`size:${(5 * 37) % 101}`);
    });
  });
});
