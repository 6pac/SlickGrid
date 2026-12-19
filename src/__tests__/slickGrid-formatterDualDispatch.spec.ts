/**
 * Formatter dual dispatch: the same formatters written in the item convention, flagged with markDPFormatter, and left
 * unflagged under `defaultFormatterApi: 'dp'` render identical cells over a plain array and a grouped DataView,
 * including after edits, row and cell updates, the add-new row, row metadata overrides and asyncPostRender; and
 * `logDeprecatedMethods` reports each convention as it should.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Column, GridOption } from '../models';
import { SlickGrid } from '../slick.grid';
import { markDPFormatter } from '../slick.core';
import { SlickDataView } from '../slick.dataview';
import { SlickGroupItemMetadataProvider } from '../slick.groupitemmetadataprovider';
import { Formatters } from '../slick.formatters';
import { TextEditor } from '../slick.editors';

type Kind = 'array' | 'dataview';
type Mode = 'item' | 'dp-flagged' | 'dp-default';
type GridContext = { grid: SlickGrid<any, Column>; items: any[]; container: HTMLDivElement };

const ROWS = 16;

const makeItems = () =>
  Array.from({ length: ROWS }, (_, i) => ({ id: i, title: `Task ${i}`, effort: i * 5, pct: (i * 7) % 100, done: i % 3 === 0, team: i % 2 ? 'B' : 'A' }));

const itemFormatters: Record<string, any> = {
  title: function titleItem(_row: number, _cell: number, value: any, _columnDef: Column, item: any) { return `<b>${value}</b> (${item.effort})`; },
  effort: function effortItem(_row: number, _cell: number, value: any, _columnDef: Column, item: any) { return item.done ? `<i>${value}</i>` : String(value); },
  override: function overrideItem(_row: number, _cell: number, _value: any, _columnDef: Column, item: any) { return `meta:${item.title}`; },
  action: Object.assign(function actionItem(_row: number, _cell: number, _value: any, _columnDef: Column, item: any) { return item ? 'del' : 'add'; }, { callForUnloadedRows: true }),
};
const dpFormatters: Record<string, (...args: any[]) => string> = {
  title: (row, _cell, value, _columnDef, _grid, dp) => `<b>${value}</b> (${dp.getValueByColName(row, 'effort')})`,
  effort: (row, _cell, value, _columnDef, _grid, dp) => (dp.getValueByColName(row, 'done') ? `<i>${value}</i>` : String(value)),
  override: (row, _cell, _value, _columnDef, _grid, dp) => `meta:${dp.getValueByColName(row, 'title')}`,
  action: (_row, _cell, _value, _columnDef, _grid, _dp, hasRow) => (hasRow ? 'del' : 'add'),
};
const itemPostRender = function itemPostRender(node: HTMLElement, _row: number, item: any) { node.textContent = `post:${item.title}`; };
const dpPostRender = (node: HTMLElement, row: number, grid: SlickGrid) => { node.textContent = `post:${grid.getDataProvider().getValueByColName(row, 'title')}`; };

/** The formatter set for a mode: the item-convention originals, or fresh wrappers of the DataProvider ones, flagged or not. */
const formattersFor = (mode: Mode) => {
  if (mode === 'item') {
    return { f: itemFormatters, post: itemPostRender as any };
  }
  const f: Record<string, any> = {};
  Object.keys(dpFormatters).forEach((key) => {
    const fn: any = (...args: any[]) => dpFormatters[key](...args);
    if (key === 'action') {
      fn.callForUnloadedRows = true;
    }
    f[key] = mode === 'dp-flagged' ? markDPFormatter(fn) : fn;
  });
  const post: any = (...args: any[]) => (dpPostRender as any)(...args);
  if (mode === 'dp-flagged') {
    post.usesDataProvider = true;
  }
  return { f, post };
};

const makeColumns = (mode: Mode): Column[] => {
  const set = formattersFor(mode);
  return [
    { id: 'title', name: 'Title', field: 'title', width: 160, formatter: set.f.title, editor: TextEditor as any },
    { id: 'effort', name: 'Effort', field: 'effort', width: 90, formatter: set.f.effort },
    { id: 'pct', name: 'Pct', field: 'pct', width: 90, formatter: Formatters.PercentComplete },
    { id: 'plain', name: 'Plain', field: 'team', width: 70 },
    { id: 'post', name: 'Post', field: 'title', width: 110, asyncPostRender: set.post },
    { id: 'action', name: 'Action', field: 'id', width: 70, formatter: set.f.action },
  ];
};

describe('SlickGrid formatter dual dispatch rendering', () => {
  let contexts: GridContext[] = [];
  let warn: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    vi.useFakeTimers();
    warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
  });

  afterEach(() => {
    contexts.forEach((ctx) => {
      ctx.grid.destroy(true);
      ctx.container.remove();
    });
    contexts = [];
    warn.mockRestore();
    vi.useRealTimers();
  });

  const createGrid = (kind: Kind, mode: Mode, extraOptions: GridOption = {}): GridContext => {
    const container = document.createElement('div');
    container.style.width = '900px';
    container.style.height = '700px';
    document.body.appendChild(container);
    const items = makeItems();
    const overrideFormatter = formattersFor(mode).f.override;
    const metadata = (row: number) => (row === 2 ? { columns: { effort: { formatter: overrideFormatter } } } : null);
    let source: any;
    let dataView: SlickDataView | undefined;
    let groupMeta: SlickGroupItemMetadataProvider | undefined;
    if (kind === 'array') {
      source = Object.assign(items, { getItemMetadata: metadata });
    } else {
      groupMeta = new SlickGroupItemMetadataProvider();
      dataView = new SlickDataView({ groupItemMetadataProvider: groupMeta });
      dataView.setItems(items);
      source = dataView;
    }
    const grid = new SlickGrid(container, source, makeColumns(mode), {
      enableCellNavigation: true,
      enableColumnReorder: false,
      editable: true,
      enableAddRow: kind === 'array',
      autoEdit: false,
      enableAsyncPostRender: true,
      asyncPostRenderDelay: 0,
      rowHeight: 25,
      devMode: { containerClientWidth: 900 },
      errorCallback: vi.fn(),
      ...(mode === 'dp-default' ? { defaultFormatterApi: 'dp' as const } : {}),
      ...extraOptions,
    });
    if (dataView) {
      grid.registerPlugin(groupMeta!);
      dataView.onRowCountChanged.subscribe(() => { grid.updateRowCount(); grid.render(); });
      dataView.onRowsChanged.subscribe((_e, args) => { grid.invalidateRows(args.rows); grid.render(); });
      dataView.setGrouping({ getter: 'team', formatter: (g: any) => `Team ${g.value}` });
    }
    grid.render();
    const ctx = { grid, items, container };
    contexts.push(ctx);
    return ctx;
  };

  const flushPostRender = () => vi.advanceTimersByTime(150);

  /** Every rendered cell's HTML, one line per row, including the add-new row when enabled. */
  const snapshot = ({ grid }: GridContext) => {
    const rows = grid.getDataLength() + (grid.getOptions().enableAddRow ? 1 : 0);
    return Array.from({ length: rows }, (_, r) =>
      `${r}: ${grid.getColumns().map((_c, c) => grid.getCellNode(r, c)?.innerHTML ?? '<none>').join(' | ')}`);
  };

  const editTitle = (ctx: GridContext, row: number, value: string) => {
    ctx.grid.setActiveCell(row, 0);
    ctx.grid.editActiveCell();
    ctx.container.querySelector<HTMLInputElement>('input.editor-text')!.value = value;
    return ctx.grid.getEditorLock().commitCurrentEdit();
  };

  const deprecationWarnings = () => warn.mock.calls.map((call) => String(call[0])).filter((text) => text.startsWith('[SlickGrid deprecation]'));

  describe.each<Kind>(['array', 'dataview'])('over a %s', (kind) => {
    let item: GridContext;
    let others: Record<string, GridContext>;

    beforeEach(() => {
      item = createGrid(kind, 'item');
      others = { 'dp-flagged': createGrid(kind, 'dp-flagged'), 'dp-default': createGrid(kind, 'dp-default') };
      flushPostRender();
    });

    it('renders the item-convention formatters', () => {
      expect(snapshot(item)[1]).toContain('<b>Task');
    });

    it('renders the item-convention asyncPostRender', () => {
      expect(snapshot(item).join()).toContain('post:Task');
    });

    it.each(['dp-flagged', 'dp-default'])('renders %s formatters the same as the item convention', (mode) => {
      expect(snapshot(others[mode])).toEqual(snapshot(item));
    });

    describe('after an edit, updateRow and updateCell', () => {
      const editRow = kind === 'array' ? 1 : 2;

      beforeEach(() => {
        [item, others['dp-flagged'], others['dp-default']].forEach((ctx) => {
          editTitle(ctx, editRow, 'Edited');
          const rowItem = ctx.grid.getDataItem(editRow + 2);
          rowItem.effort = 999;
          rowItem.done = true;
          ctx.grid.updateRow(editRow + 2);
          ctx.grid.getDataItem(editRow + 3).title = 'Cell updated';
          ctx.grid.updateCell(editRow + 3, 0);
        });
        flushPostRender();
      });

      it('re-renders the edited cell', () => {
        expect(snapshot(item)[editRow]).toContain('<b>Edited</b>');
      });

      it('re-renders the row passed to updateRow', () => {
        expect(snapshot(item)[editRow + 2]).toContain('<i>999</i>');
      });

      it('re-renders the cell passed to updateCell', () => {
        expect(snapshot(item)[editRow + 3]).toContain('Cell updated');
      });

      it.each(['dp-flagged', 'dp-default'])('renders %s formatters the same as the item convention', (mode) => {
        expect(snapshot(others[mode])).toEqual(snapshot(item));
      });
    });
  });

  describe('over an array', () => {
    beforeEach(() => {
      createGrid('array', 'item');
      flushPostRender();
    });

    it('renders the row metadata formatter override', () => {
      expect(snapshot(contexts[0])[2]).toContain('meta:Task 2');
    });

    it('renders the add-new row through the callForUnloadedRows formatter', () => {
      expect(snapshot(contexts[0])[ROWS]).toContain('add');
    });
  });

  it('renders the group rows of a grouped DataView', () => {
    const ctx = createGrid('dataview', 'item');
    flushPostRender();
    expect(snapshot(ctx).join()).toContain('Team A');
  });

  describe('logDeprecatedMethods on rendered grids', () => {
    describe('with item-convention formatters', () => {
      let formatterColumns: Record<string, number>;
      let messages: string[];

      beforeEach(() => {
        createGrid('array', 'item', { logDeprecatedMethods: true }).grid.invalidate();
        flushPostRender();
        messages = deprecationWarnings();
        formatterColumns = {};
        messages.filter((text) => text.includes('formatter ') && !text.includes('asyncPostRender')).forEach((text) => {
          const column = /for column '([^']+)'/.exec(text)?.[1] ?? '?';
          formatterColumns[column] = (formatterColumns[column] ?? 0) + 1;
        });
      });

      it('logs the title column formatter once', () => {
        expect(formatterColumns.title).toBe(1);
      });

      it('logs the effort column formatter and its row metadata override once each', () => {
        expect(formatterColumns.effort).toBe(2);
      });

      it('logs the callForUnloadedRows action formatter once', () => {
        expect(formatterColumns.action).toBe(1);
      });

      it('logs no other formatter columns', () => {
        expect(Object.keys(formatterColumns).sort()).toEqual(['action', 'effort', 'title']);
      });

      it('logs the unflagged asyncPostRender once', () => {
        expect(messages.filter((text) => text.includes('asyncPostRender itemPostRender'))).toHaveLength(1);
      });
    });

    it('logs nothing for flagged DataProvider formatters and the group formatters of a grouped DataView', () => {
      createGrid('dataview', 'dp-flagged', { logDeprecatedMethods: true });
      flushPostRender();
      expect(deprecationWarnings()).toEqual([]);
    });

    it("tells every unflagged formatter and asyncPostRender running under defaultFormatterApi: 'dp' to add the flag", () => {
      createGrid('array', 'dp-default', { logDeprecatedMethods: true });
      flushPostRender();
      const messages = deprecationWarnings();
      expect(messages.length).toBeGreaterThan(0);
      messages.forEach((text) => expect(text).toContain("only because the grid sets defaultFormatterApi: 'dp'"));
    });
  });
});
