import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Column, GridOption } from '../models';
import { SlickGrid } from '../slick.grid';
import { markDPFormatter } from '../slick.core';
import { Formatters } from '../slick.formatters';
import { SlickGroupItemMetadataProvider } from '../slick.groupitemmetadataprovider';
import { SlickCheckboxSelectColumn } from '../plugins/slick.checkboxselectcolumn';
import { SlickRowMoveManager } from '../plugins/slick.rowmovemanager';
import { TextEditor as InputEditor } from '../slick.editors';

function makeItems(count: number) {
  return Array.from({ length: count }, (_, i) => ({ id: i, name: `row ${i}`, size: i * 10 }));
}

describe('SlickGrid formatter dual dispatch', () => {
  let grid: SlickGrid<any, Column> | undefined;
  let container: HTMLDivElement;
  let warn: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
  });

  afterEach(() => {
    grid?.destroy(true);
    grid = undefined;
    container?.remove();
    warn.mockRestore();
    vi.useRealTimers();
  });

  const createGrid = (data: any, gridColumns: Column[], options: GridOption = {}): SlickGrid<any, Column> => {
    container = document.createElement('div');
    container.style.width = '600px';
    container.style.height = '300px';
    document.body.appendChild(container);
    grid = new SlickGrid(container, data, gridColumns, { enableCellNavigation: true, devMode: {}, ...options });
    return grid;
  };

  const deprecationWarnings = () => warn.mock.calls.map((call) => String(call[0])).filter((text) => text.startsWith('[SlickGrid deprecation]'));

  describe('conventions', () => {
    it('calls an unflagged formatter with (row, cell, value, columnDef, dataContext, grid)', () => {
      const items = makeItems(3);
      const formatter = vi.fn((_row: number, _cell: number, value: any) => `item:${value}`);
      const g = createGrid(items, [{ id: 'name', field: 'name', name: 'Name', formatter }]);

      expect(g.getCellNode(1, 0)?.textContent).toBe('item:row 1');
      const call = formatter.mock.calls.find((args) => args[0] === 1)!;
      expect(call).toHaveLength(6);
      expect(call.slice(1, 3)).toEqual([0, 'row 1']);
      expect(call[3].id).toBe('name');
      expect(call[4]).toBe(items[1]);
      expect(call[5]).toBe(g);
    });

    it('calls a flagged formatter with (row, cell, value, columnDef, grid, dataProvider, hasRow)', () => {
      const formatter = vi.fn((row: number, _cell: number, value: any, _col: Column, _grid: any, dataProvider: any) => `dp:${value}:${dataProvider.getValueByColName(row, 'size')}`);
      const g = createGrid(makeItems(3), [{ id: 'name', field: 'name', name: 'Name', formatter: markDPFormatter(formatter) }]);

      expect(g.getCellNode(2, 0)?.textContent).toBe('dp:row 2:20');
      const call = formatter.mock.calls.find((args) => args[0] === 2)!;
      expect(call).toHaveLength(7);
      expect(call[4]).toBe(g);
      expect(call[5]).toBe(g.getDataProvider());
      expect(call[6]).toBe(true);
    });

    it("calls unflagged formatters in the DataProvider convention under defaultFormatterApi: 'dp', but not ones declared item", () => {
      const items = makeItems(2);
      const unflagged = vi.fn((_row: number, _cell: number, value: any, _col: Column, gridArg: any) => (gridArg instanceof SlickGrid ? `dp:${value}` : 'wrong'));
      const declaredItem = Object.assign(vi.fn((_row: number, _cell: number, _value: any, _col: Column, dataContext: any) => `item:${dataContext.size}`), { usesDataProvider: false });
      const g = createGrid(items, [
        { id: 'name', field: 'name', name: 'Name', formatter: unflagged },
        { id: 'size', field: 'size', name: 'Size', formatter: declaredItem },
      ], { defaultFormatterApi: 'dp' });

      expect(g.getCellNode(1, 0)?.textContent).toBe('dp:row 1');
      expect(unflagged.mock.calls[0][5]).toBe(g.getDataProvider());
      expect(g.callFormatter(declaredItem, 1, 1, 10, g.getColumns()[1], items[1])).toBe('item:10');
      expect(declaredItem.mock.calls[0][4]).toBe(items[1]);
    });

    it('formats through the same dispatch in updateCell, updateRow and after an edit', () => {
      const items = makeItems(3);
      const formatter = markDPFormatter(vi.fn((_row: number, _cell: number, value: any) => `dp:${value}`));
      const g = createGrid(items, [{ id: 'name', field: 'name', name: 'Name', formatter, editor: InputEditor as any }], { editable: true, autoEdit: false });

      items[1].name = 'changed';
      g.updateCell(1, 0);
      expect(g.getCellNode(1, 0)?.textContent).toBe('dp:changed');

      items[2].name = 'row update';
      g.updateRow(2);
      expect(g.getCellNode(2, 0)?.textContent).toBe('dp:row update');

      g.setActiveCell(0, 0);
      g.editActiveCell();
      g.getEditorLock().cancelCurrentEdit();
      expect(g.getCellNode(0, 0)?.textContent).toBe('dp:row 0');
    });

    it('empties a cell in updateRow when the row has no data', () => {
      const items = makeItems(2);
      const g = createGrid(items, [{ id: 'name', field: 'name', name: 'Name' }]);
      vi.spyOn(g, 'getDataItem').mockReturnValue(undefined as any);
      g.updateRow(1);
      expect(g.getCellNode(1, 0)?.textContent).toBe('');
    });

    it('dispatches formatterOverride and formatter the same way during autosize', () => {
      const items = makeItems(2);
      const override = markDPFormatter(vi.fn((_row: number, _cell: number, value: any) => `override:${value}`));
      const itemFormatter = vi.fn((_row: number, _cell: number, value: any) => `item:${value}`);
      const g = createGrid(items, [
        { id: 'name', field: 'name', name: 'Name', formatterOverride: override as any, formatter: itemFormatter },
        { id: 'size', field: 'size', name: 'Size', formatter: itemFormatter },
      ]);
      const internals = g as any;
      const rowInfo = (colIndex: number, field: string) => ({ startIndex: 0, endIndex: 1, colIndex, getRowVal: (i: number) => (items as any)[i][field], provider: g.getDataProvider() });

      itemFormatter.mockClear();
      internals.getColWidth(g.getColumns()[0], internals._canvasNode, rowInfo(0, 'name'));
      expect((override as any).mock.calls[0]).toHaveLength(7);
      expect((override as any).mock.calls[0][5]).toBe(g.getDataProvider());
      expect(itemFormatter).not.toHaveBeenCalled();

      internals.getColWidth(g.getColumns()[1], internals._canvasNode, rowInfo(1, 'size'));
      expect(itemFormatter.mock.calls[0][4]).toBe(items[0]);
    });
  });

  it('dispatches during canvas text measurement too', () => {
    const items = makeItems(2);
    const override = markDPFormatter(vi.fn((_row: number, _cell: number, value: any) => `override:${value}`));
    const itemFormatter = vi.fn((_row: number, _cell: number, value: any) => `item:${value}`);
    const g = createGrid(items, [
      { id: 'name', field: 'name', name: 'Name', formatterOverride: override as any, autoSize: { widthEvalMode: 'CANV' } as any },
      { id: 'size', field: 'size', name: 'Size', formatter: itemFormatter, autoSize: { widthEvalMode: 'CANV' } as any },
    ]);
    const internals = g as any;
    internals.canvas_context = { font: '', measureText: (text: string) => ({ width: text.length }) };
    const rowInfo = (colIndex: number, field: string) => ({ startIndex: 0, endIndex: 1, colIndex, getRowVal: (i: number) => (items as any)[i][field], provider: g.getDataProvider() });

    internals.getColWidth(g.getColumns()[0], internals._canvasNode, rowInfo(0, 'name'));
    expect((override as any).mock.calls[0][5]).toBe(g.getDataProvider());
    itemFormatter.mockClear();
    internals.getColWidth(g.getColumns()[1], internals._canvasNode, rowInfo(1, 'size'));
    expect(itemFormatter.mock.calls[0][4]).toBe(items[0]);
  });

  describe('rows without data', () => {
    it('only calls a formatter flagged callForUnloadedRows for the add-new row, with hasRow false', () => {
      const plain = vi.fn(() => 'plain');
      const unloaded = Object.assign(markDPFormatter(vi.fn((_row: number, _cell: number, _value: any, _col: Column, _grid: any, _dp: any, hasRow: boolean) => (hasRow ? 'loaded' : 'empty'))), { callForUnloadedRows: true });
      const g = createGrid(makeItems(2), [{ id: 'name', field: 'name', name: 'Name', formatter: unloaded }], { enableAddRow: true, editable: true });

      expect(g.getCellNode(2, 0)?.textContent).toBe('empty');
      expect(g.getCellNode(1, 0)?.textContent).toBe('loaded');

      g.setColumns([{ id: 'name', field: 'name', name: 'Name', formatter: plain }]);
      plain.mockClear();
      g.invalidate();
      expect(plain.mock.calls.every((args: any[]) => args[0] < 2)).toBe(true);
      expect(g.getCellNode(2, 0)?.textContent).toBe('');
    });

    it('passes hasRow false and no value for a row the provider has not loaded', () => {
      const provider: any = {
        dataProviderType: 'Test.Lazy',
        rowCount: () => 3,
        rowIsLoaded: (row: number) => row !== 1,
        rowMetadata: () => null,
        rowData: (row: number) => (row !== 1 ? { name: `row ${row}` } : undefined),
        getValueByColObject: (row: number) => `row ${row}`,
        getValueByColName: (row: number) => `row ${row}`,
      };
      const formatter = Object.assign(markDPFormatter(vi.fn((_row: number, _cell: number, value: any, _col: Column, _grid: any, _dp: any, hasRow: boolean) => `${hasRow}:${value}`)), { callForUnloadedRows: true });
      const g = createGrid(provider, [{ id: 'name', field: 'name', name: 'Name', formatter }], { dataProvider: provider });

      expect(g.getCellNode(0, 0)?.textContent).toBe('true:row 0');
      expect(g.getCellNode(1, 0)?.textContent).toBe('false:undefined');
    });
  });

  describe('asyncPostRender', () => {
    it('passes the grid to a flagged asyncPostRender and the item to an unflagged one', () => {
      vi.useFakeTimers();
      const items = makeItems(2);
      const dpRender = Object.assign(vi.fn(), { usesDataProvider: true as const });
      const itemRender = vi.fn();
      const g = createGrid(items, [
        { id: 'name', field: 'name', name: 'Name', asyncPostRender: dpRender },
        { id: 'size', field: 'size', name: 'Size', asyncPostRender: itemRender },
      ], { enableAsyncPostRender: true, asyncPostRenderDelay: 1 });
      g.render();
      vi.advanceTimersByTime(50);

      const dpCall = dpRender.mock.calls.find((args) => args[1] === 1)!;
      expect(dpCall[2]).toBe(g);
      expect(dpCall[3].id).toBe('name');
      const itemCall = itemRender.mock.calls.find((args) => args[1] === 1);
      if (itemCall) {
        expect(itemCall[2]).toBe(items[1]);
      }
      const direct = (g as any).usesDataProviderConvention(itemRender, g.getColumns()[1], 'asyncPostRender');
      expect(direct).toBe(false);
    });
  });

  describe('built-in formatters', () => {
    it('flags the default formatter and Slick.Formatters as DataProvider-native', () => {
      const g = createGrid(makeItems(1), [{ id: 'name', field: 'name', name: 'Name' }]);
      expect((g.getOptions().defaultFormatter as any).usesDataProvider).toBe(true);
      expect(g.getCellNode(0, 0)?.textContent).toBe('row 0');
      Object.values(Formatters).forEach((formatter) => expect(formatter.usesDataProvider).toBe(true));
    });

    it('declares the item convention on plugin and group formatters', () => {
      createGrid(makeItems(1), [{ id: 'name', field: 'name', name: 'Name' }]);
      const checkbox = new SlickCheckboxSelectColumn();
      const rowMove = new SlickRowMoveManager();
      const groups = new SlickGroupItemMetadataProvider();

      expect((checkbox.getColumnDefinition().formatter as any).usesDataProvider).toBe(false);
      expect((rowMove.getColumnDefinition().formatter as any).usesDataProvider).toBe(false);
      expect((groups.getOptions().groupFormatter as any).usesDataProvider).toBe(false);
      expect((groups.getOptions().totalsFormatter as any).usesDataProvider).toBe(false);
    });
  });

  describe('logDeprecatedMethods', () => {
    const itemFormatter = function nameFormatter(_row: number, _cell: number, value: any) { return `${value}`; };

    it('is silent by default', () => {
      createGrid(makeItems(5), [{ id: 'name', field: 'name', name: 'Name', formatter: itemFormatter }]);
      expect(deprecationWarnings()).toHaveLength(0);
    });

    it('logs an item-convention formatter once per column, with the upgrade path', () => {
      const shared = function sharedFormatter(_row: number, _cell: number, value: any) { return `${value}`; };
      const g = createGrid(makeItems(5), [
        { id: 'name', field: 'name', name: 'Name', formatter: shared },
        { id: 'size', field: 'size', name: 'Size', formatter: shared },
      ], { logDeprecatedMethods: true });
      g.invalidate();
      (g as any).callFormatter(shared, 0, 1, 0, g.getColumns()[1], {});

      const messages = deprecationWarnings();
      expect(messages).toHaveLength(2);
      expect(messages[0]).toContain("formatter sharedFormatter for column 'name' (field 'name')");
      expect(messages[0]).toContain('item convention (row, cell, value, columnDef, dataContext, grid)');
      expect(messages[0]).toContain('(row, cell, value, columnDef, grid, dataProvider, hasRow)');
      expect(messages[0]).toContain('Slick.markDPFormatter(sharedFormatter)');
      expect(messages[0]).toContain('Before:');
      expect(messages[0]).toContain('usesDataProvider = false');
      expect(messages[0]).toContain('docs/grid-functionality/data-provider.md');
      expect(messages[1]).toContain("column 'size'");
    });

    it('logs nothing for flagged formatters, declared item formatters or the built-ins', () => {
      createGrid(makeItems(3), [
        { id: 'name', field: 'name', name: 'Name', formatter: markDPFormatter((_r: number, _c: number, value: any) => `${value}`) },
        { id: 'size', field: 'size', name: 'Size', formatter: Object.assign(itemFormatter.bind(null), { usesDataProvider: false }) },
        { id: 'pct', field: 'size', name: 'Pct', formatter: Formatters.PercentComplete },
        { id: 'plain', field: 'name', name: 'Plain' },
      ], { logDeprecatedMethods: true });
      expect(deprecationWarnings()).toHaveLength(0);
    });

    it("tells an unflagged formatter running under defaultFormatterApi: 'dp' to add the flag", () => {
      const [anonymous] = [(_r: number, _c: number, value: any) => `${value}`];
      const g = createGrid(makeItems(3), [{ id: 'name', field: 'name', name: 'Name', formatter: anonymous }], { logDeprecatedMethods: true, defaultFormatterApi: 'dp' });
      const messages = deprecationWarnings();
      expect(messages).toHaveLength(1);
      expect(messages[0]).toContain("only because the grid sets defaultFormatterApi: 'dp'");
      expect(messages[0]).toContain('Slick.markDPFormatter(fn)');
      expect(messages[0]).toContain('formatter <anonymous>');
      expect(g.getCellNode(0, 0)?.textContent).toBe('row 0');
    });

    it('logs an unflagged asyncPostRender with its own signatures', () => {
      const g = createGrid(makeItems(1), [{ id: 'name', field: 'name', name: 'Name' }], { logDeprecatedMethods: true });
      const internals = g as any;
      function postRender() { /* noop */ }
      internals.usesDataProviderConvention(postRender, g.getColumns()[0], 'asyncPostRender');
      internals.usesDataProviderConvention(postRender, g.getColumns()[0], 'asyncPostRender');
      g.setOptions({ defaultFormatterApi: 'dp' });
      function postRenderDP() { /* noop */ }
      internals.usesDataProviderConvention(postRenderDP, g.getColumns()[0], 'asyncPostRender');

      const [anonymous] = [() => { /* noop */ }];
      internals.usesDataProviderConvention(anonymous, { id: 'nofield' }, 'asyncPostRender');

      const messages = deprecationWarnings();
      expect(messages).toHaveLength(3);
      expect(messages[2]).toContain("asyncPostRender <anonymous> for column 'nofield' has");
      expect(messages[2]).toContain('fn.usesDataProvider = true');
      expect(messages[0]).toContain('asyncPostRender postRender');
      expect(messages[0]).toContain('(cellNode, row, dataContext, columnDef, process)');
      expect(messages[0]).toContain('postRender.usesDataProvider = true');
      expect(messages[1]).toContain('(cellNode, row, grid, columnDef, process)');
    });

    it('logs other deprecations once per site and key, built lazily, only when on', () => {
      const g = createGrid(makeItems(1), [{ id: 'name', field: 'name', name: 'Name' }]);
      const message = vi.fn(() => 'old accessor');
      g.logDeprecated('site', 'a', message);
      expect(message).not.toHaveBeenCalled();

      g.setOptions({ logDeprecatedMethods: true });
      g.logDeprecated('site', 'a', message);
      g.logDeprecated('site', 'a', message);
      g.logDeprecated('site', 'b', 'plain text');
      expect(message).toHaveBeenCalledTimes(1);
      expect(deprecationWarnings()).toEqual(['[SlickGrid deprecation] old accessor', '[SlickGrid deprecation] plain text']);
    });
  });
});
