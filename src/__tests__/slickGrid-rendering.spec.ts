import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Column, GridOption } from '../models';
import { SlickGrid } from '../slick.grid';

vi.useFakeTimers();

describe('SlickGrid rendering', () => {
  let grid: SlickGrid<any, Column> | undefined;
  let container: HTMLDivElement;

  afterEach(() => {
    grid?.destroy(true);
    grid = undefined;
    container?.remove();
    vi.restoreAllMocks();
  });

  const createGrid = (gridData: any, columns: Column[], options: GridOption = {}, size = { width: 800, height: 400 }): SlickGrid<any, Column> => {
    container = document.createElement('div');
    container.style.width = `${size.width}px`;
    container.style.height = `${size.height}px`;
    document.body.appendChild(container);
    grid = new SlickGrid(container, gridData, columns, {
      enableCellNavigation: true,
      enableColumnReorder: false,
      rowHeight: 25,
      devMode: { containerClientWidth: size.width },
      errorCallback: vi.fn(),
      ...options,
    });
    return grid;
  };

  // jsdom has no layout: give the scroll containers the extents the grid clamps its scroll position against
  const stubScrollExtents = (slickGrid: SlickGrid<any, Column>, scrollWidth?: number) => {
    const internals = slickGrid as any;
    const scrollerY = internals._viewportScrollContainerY as HTMLElement;
    const scrollerX = internals._viewportScrollContainerX as HTMLElement;
    Object.defineProperty(scrollerY, 'clientHeight', { configurable: true, get: () => internals.viewportH });
    Object.defineProperty(scrollerY, 'scrollHeight', { configurable: true, get: () => internals.h });
    if (scrollWidth !== undefined) {
      Object.defineProperty(scrollerX, 'clientWidth', { configurable: true, get: () => internals.viewportW });
      Object.defineProperty(scrollerX, 'scrollWidth', { configurable: true, value: scrollWidth });
    }
  };

  // setting scrollTop/scrollLeft in jsdom fires no scroll event, so dispatch it like the browser would
  const scrollViewport = (slickGrid: SlickGrid<any, Column>, top?: number, left?: number) => {
    const internals = slickGrid as any;
    if (left !== undefined) {
      internals._viewportScrollContainerX.scrollLeft = left;
      internals._viewportScrollContainerX.dispatchEvent(new Event('scroll'));
    }
    if (top !== undefined) {
      internals._viewportScrollContainerY.scrollTop = top;
      internals._viewportScrollContainerY.dispatchEvent(new Event('scroll'));
    }
  };

  const getRowNode = (row: number) => container.querySelector<HTMLElement>(`.slick-row[data-row="${row}"]`);

  // top of a row element regardless of the row positioning style (transform or top)
  const topOf = (rowNode: HTMLElement) => {
    if (rowNode.style.top) {
      return parseFloat(rowNode.style.top);
    }
    const match = /translateY\(([-0-9.]+)px\)/.exec(rowNode.style.transform || '');
    return match ? parseFloat(match[1]) : NaN;
  };

  // the rows the viewport shows at its current (clamped) scroll position
  const getViewportRows = (slickGrid: SlickGrid<any, Column>) => {
    const internals = slickGrid as any;
    const scrollTop = internals._viewportScrollContainerY.scrollTop;
    const first = slickGrid.getRowFromPosition(scrollTop);
    const last = Math.min(slickGrid.getDataLength() - 1, slickGrid.getRowFromPosition(scrollTop + internals.viewportH - 1));
    return Array.from({ length: last - first + 1 }, (_, i) => first + i);
  };

  describe('off-viewport alwaysRenderColumn routing', () => {
    // column 0 is pinned left, column 5 is always rendered but belongs to the scrolling band
    const ALWAYS_RENDER_COL = 5;
    const columns = Array.from({ length: 30 }, (_, c) => ({
      id: `c${c}`,
      field: `c${c}`,
      name: `Col ${c}`,
      width: 100,
      alwaysRenderColumn: c === ALWAYS_RENDER_COL,
    })) as Column[];
    const data = Array.from({ length: 100 }, (_, r) => {
      const item: any = { id: r };
      columns.forEach((column) => (item[column.field] = `r${r}c${column.field.slice(1)}`));
      return item;
    });

    beforeEach(() => {
      const slickGrid = createGrid(data, columns, { pinning: { columns: { left: 0 } } }, { width: 700, height: 300 });
      stubScrollExtents(slickGrid, 3000);

      // scroll far right first, on rows already rendered, so the cached horizontal range moves past column 5;
      // then scroll down to row 80, which was never rendered and renders fresh with column 5 off the left edge
      scrollViewport(slickGrid, undefined, 2400);
      vi.runAllTimers();
      scrollViewport(slickGrid, 1900);
      vi.runAllTimers();
      slickGrid.render();
    });

    it('renders the alwaysRenderColumn cell of a row rendered while the column is scrolled off the left edge', () => {
      expect(grid!.getCellNode(80, ALWAYS_RENDER_COL)).toBeTruthy();
    });

    it('appends that off-viewport alwaysRenderColumn cell to the scrolling region of its own band', () => {
      expect(grid!.getCellNode(80, ALWAYS_RENDER_COL)!.parentElement!.classList.contains('slick-scrolling-cells')).toBe(true);
    });

    it('keeps the pinned-left column cell of the same row in the pinned-left region', () => {
      expect(grid!.getCellNode(80, 0)!.parentElement!.classList.contains('slick-pinned-left-cells')).toBe(true);
    });
  });

  describe('horizontalViewportBuffer', () => {
    const VIEWPORT_WIDTH = 800;
    const columns = Array.from({ length: 100 }, (_, c) => ({ id: `c${c}`, field: `c${c}`, name: `Col ${c}`, width: 100 })) as Column[];
    const data = Array.from({ length: 20 }, (_, id) => ({ id }));

    const createWideGrid = (options: GridOption = {}) => {
      const slickGrid = createGrid(data, columns, options, { width: VIEWPORT_WIDTH, height: 300 });
      stubScrollExtents(slickGrid, columns.length * 100);
      return slickGrid;
    };

    // the columns the viewport shows at this scroll position that have no cell in the first row
    const getBlankColumns = (slickGrid: SlickGrid<any, Column>, left: number) =>
      columns.map((_, c) => c).filter((c) => c * 100 < left + VIEWPORT_WIDTH && (c + 1) * 100 > left && !slickGrid.getCellNode(0, c));

    it.each([
      ['defaults to one viewport width', undefined, 2200, 4600],
      ['applies a fraction of the viewport width', 0.25, 2800, 4000],
      ['renders only the viewport when set to 0', 0, 3000, 3800],
      ['treats a negative value as 0', -1, 3000, 3800],
    ])('%s on each side of the rendered range', (_, horizontalViewportBuffer, leftPx, rightPx) => {
      const slickGrid = createWideGrid(horizontalViewportBuffer === undefined ? {} : { horizontalViewportBuffer });

      expect(slickGrid.getRenderedRange(0, 3000)).toMatchObject({ leftPx, rightPx });
    });

    it.each([0, 0.25, 0.5, 1, 2])('leaves no blank cells in the viewport while scrolling with a buffer of %s', (horizontalViewportBuffer) => {
      const slickGrid = createWideGrid({ horizontalViewportBuffer });

      for (const left of [100, 300, 600, 630, 700, 900]) {
        scrollViewport(slickGrid, undefined, left);
        vi.runAllTimers();

        expect(getBlankColumns(slickGrid, left)).toEqual([]);
      }
    });

    it('waits until most of the default buffer is scrolled before rendering again', () => {
      const slickGrid = createWideGrid();
      const onRenderedSpy = vi.fn();
      slickGrid.onRendered.subscribe(onRenderedSpy);

      scrollViewport(slickGrid, undefined, 640);
      vi.runAllTimers();
      expect(onRenderedSpy).not.toHaveBeenCalled();

      scrollViewport(slickGrid, undefined, 641);
      vi.runAllTimers();
      expect(onRenderedSpy).toHaveBeenCalledTimes(1);
    });
  });

  describe('synchronous scrolling and cell rendering fast paths', () => {
    const columns = Array.from({ length: 30 }, (_, col) => ({ id: `c${col}`, field: 'value', name: `Column ${col}`, width: 100 })) as Column[];
    let renders = 0;

    const mount = (options: GridOption = {}, count = 500000) => {
      const data = { getLength: () => count, getItem: (row: number) => ({ id: row, value: `Row ${row}` }) };
      const slickGrid = createGrid(data, columns, options);
      stubScrollExtents(slickGrid);
      renders = 0;
      slickGrid.onRendered.subscribe(() => renders++);
      return slickGrid;
    };

    // rows of the current viewport that are missing or not placed at their getRowTop() position
    const rowPositionErrors = (slickGrid: SlickGrid<any, Column>) =>
      getViewportRows(slickGrid).filter((row) => {
        const rowNode = getRowNode(row);
        return !rowNode || topOf(rowNode) !== slickGrid.getRowTop(row);
      });

    // cells of the current viewport (columns 0-7 fit the 800px wide grid) that are missing or show another row
    const cellContentErrors = (slickGrid: SlickGrid<any, Column>) =>
      getViewportRows(slickGrid).flatMap((row) =>
        Array.from({ length: 8 }, (_, col) => col)
          .filter((col) => slickGrid.getCellNode(row, col)?.textContent !== `Row ${row}`)
          .map((col) => `${row}:${col}`)
      );

    const JUMPS = [2000, 12000, 6000, 1e9, 0];

    it('defaults scrollRenderThrottling to 0', () => {
      expect(mount().getOptions().scrollRenderThrottling).toBe(0);
    });

    it.each([50000, 500000])('renders once per large jump or reversal with %i rows', (count) => {
      const slickGrid = mount({}, count);
      JUMPS.forEach((top) => scrollViewport(slickGrid, top));

      expect(renders).toBe(JUMPS.length);
    });

    it.each([50000, 500000])('places every viewport row at its getRowTop() after each large jump with %i rows', (count) => {
      const slickGrid = mount({}, count);
      const errors = JUMPS.flatMap((top) => {
        scrollViewport(slickGrid, top);
        return rowPositionErrors(slickGrid).map((row) => `${top}:${row}`);
      });

      expect(errors).toEqual([]);
    });

    it.each([50000, 500000])('renders the content of every viewport cell after each large jump with %i rows', (count) => {
      const slickGrid = mount({}, count);
      const errors = JUMPS.flatMap((top) => {
        scrollViewport(slickGrid, top);
        return cellContentErrors(slickGrid).map((cell) => `${top}:${cell}`);
      });

      expect(errors).toEqual([]);
    });

    it('renders the first large jump immediately and queues the next one with opt-in timer throttling', () => {
      const slickGrid = mount({ scrollRenderThrottling: 10 });
      scrollViewport(slickGrid, 2000);
      scrollViewport(slickGrid, 12000);

      expect(renders).toBe(1);
    });

    it('renders the queued jump once the opt-in throttling period has elapsed', () => {
      const slickGrid = mount({ scrollRenderThrottling: 10 });
      scrollViewport(slickGrid, 2000);
      scrollViewport(slickGrid, 12000);
      vi.advanceTimersByTime(10);

      expect(renders).toBe(2);
    });

    it('places the rows of the queued jump at their getRowTop() once rendered', () => {
      const slickGrid = mount({ scrollRenderThrottling: 10 });
      scrollViewport(slickGrid, 2000);
      scrollViewport(slickGrid, 12000);
      vi.advanceTimersByTime(10);

      expect(rowPositionErrors(slickGrid)).toEqual([]);
    });

    it('holds a queued jump for the scrollRenderThrottling period set through setOptions, not the period the grid was built with', () => {
      const slickGrid = mount();
      slickGrid.setOptions({ scrollRenderThrottling: 10 });
      renders = 0;
      scrollViewport(slickGrid, 2000);
      scrollViewport(slickGrid, 12000);
      vi.advanceTimersByTime(5);

      expect(renders).toBe(1);
    });

    it('renders a queued jump after the scrollRenderThrottling period set through setOptions', () => {
      const slickGrid = mount();
      slickGrid.setOptions({ scrollRenderThrottling: 10 });
      renders = 0;
      scrollViewport(slickGrid, 2000);
      scrollViewport(slickGrid, 12000);
      vi.advanceTimersByTime(10);

      expect(renders).toBe(2);
    });

    describe('applyHtmlCode()', () => {
      let sanitizer: ReturnType<typeof vi.fn>;
      let node: HTMLDivElement;

      beforeEach(() => {
        const slickGrid = mount();
        sanitizer = vi.fn((value: string) => (value === '<b>unsafe</b>' ? '<em>safe</em>' : value));
        slickGrid.setOptions({ enableHtmlRendering: true, sanitizer });
        sanitizer.mockClear();
        node = document.createElement('div');
      });

      it('skips the sanitizer for plain text', () => {
        grid!.applyHtmlCode(node, 'Task 123');

        expect(sanitizer).not.toHaveBeenCalled();
      });

      it('applies plain text as is', () => {
        grid!.applyHtmlCode(node, 'Task 123');

        expect(node.textContent).toBe('Task 123');
      });

      it('sanitizes text with an HTML entity', () => {
        grid!.applyHtmlCode(node, 'A &amp; B');

        expect(sanitizer).toHaveBeenCalledWith('A &amp; B');
      });

      it('parses an HTML entity', () => {
        grid!.applyHtmlCode(node, 'A &amp; B');

        expect(node.textContent).toBe('A & B');
      });

      it('renders the sanitized HTML of markup', () => {
        grid!.applyHtmlCode(node, '<b>unsafe</b>');

        expect(node.innerHTML).toBe('<em>safe</em>');
      });
    });

    describe('formatter style', () => {
      const mountWithFormatter = (formatter: Column['formatter']) => {
        const slickGrid = mount();
        const gridColumns = slickGrid.getColumns().map((column, index) => (index === 0 ? { ...column, formatter } : column));
        slickGrid.setColumns(gridColumns);
        return slickGrid;
      };

      it.each([
        ['a CSS string', 'background-color: red; font-weight: bold'],
        ['a style object', { backgroundColor: 'red', fontWeight: 'bold' }],
      ])('applies %s to the cell when it is rendered', (_name, style) => {
        const slickGrid = mountWithFormatter((_row, _cell, value) => ({ text: value, style }));
        const cellNode = slickGrid.getCellNode(0, 0)!;

        expect(cellNode.style.backgroundColor).toBe('red');
        expect(cellNode.style.fontWeight).toBe('bold');
        expect(cellNode.textContent).toBe('Row 0');
      });

      it('replaces the previous style when the cell is updated', () => {
        let style: string | undefined = 'background-color: red; font-weight: bold';
        const slickGrid = mountWithFormatter((_row, _cell, value) => ({ text: value, style }));

        style = 'background-color: blue';
        slickGrid.updateCell(0, 0);
        expect(slickGrid.getCellNode(0, 0)!.style.cssText).toBe('background-color: blue;');

        style = undefined;
        slickGrid.updateRow(0);
        expect(slickGrid.getCellNode(0, 0)!.style.cssText).toBe('');
      });

      it('clears the style when the formatter goes back to returning plain text', () => {
        let styled = true;
        const slickGrid = mountWithFormatter((_row, _cell, value) => (styled ? { text: value, style: 'color: red' } : value));

        styled = false;
        slickGrid.updateCell(0, 0);

        expect(slickGrid.getCellNode(0, 0)!.style.color).toBe('');
        expect(slickGrid.getCellNode(0, 0)!.textContent).toBe('Row 0');
      });

      it('keeps inline styles that did not come from the formatter', () => {
        const slickGrid = mountWithFormatter((_row, _cell, value) => value);
        const cellNode = document.createElement('div');
        cellNode.style.height = '50px';

        slickGrid.applyFormatResultToCellNode({ text: 'a', style: 'color: red' }, cellNode);
        expect(cellNode.style.cssText).toBe('height: 50px; color: red;');

        slickGrid.applyFormatResultToCellNode('b', cellNode);
        expect(cellNode.style.cssText).toBe('height: 50px;');
      });

      it('does not copy the style of an element returned by the formatter', () => {
        const slickGrid = mountWithFormatter((_row, _cell, value) => {
          const span = document.createElement('span');
          span.style.color = 'red';
          span.textContent = value;
          return span;
        });

        expect(slickGrid.getCellNode(0, 0)!.style.color).toBe('');
      });

      it('applies a CSSStyleDeclaration style object to the cell when it is rendered', () => {
        const source = document.createElement('div').style;
        source.backgroundColor = 'red';
        source.fontWeight = 'bold';
        const slickGrid = mountWithFormatter((_row, _cell, value) => ({ text: value, style: source }));
        const cellNode = slickGrid.getCellNode(0, 0)!;

        expect(cellNode.style.backgroundColor).toBe('red');
        expect(cellNode.style.fontWeight).toBe('bold');
        expect(cellNode.textContent).toBe('Row 0');
      });

      it('replaces and clears a CSSStyleDeclaration style on later updates', () => {
        let style: CSSStyleDeclaration | undefined = document.createElement('div').style;
        style.backgroundColor = 'red';
        const slickGrid = mountWithFormatter((_row, _cell, value) => ({ text: value, style }));

        const cellNode = slickGrid.getCellNode(0, 0)!;
        expect(cellNode.style.backgroundColor).toBe('red');

        const replacement = document.createElement('div').style;
        replacement.color = 'green';
        style = replacement;
        slickGrid.updateCell(0, 0);
        expect(cellNode.style.backgroundColor).toBe('');
        expect(cellNode.style.color).toBe('green');

        style = undefined;
        slickGrid.updateRow(0);
        expect(cellNode.style.cssText).toBe('');
      });

      it('keeps inline styles that did not come from a CSSStyleDeclaration style', () => {
        const slickGrid = mountWithFormatter((_row, _cell, value) => value);
        const cellNode = document.createElement('div');
        cellNode.style.height = '50px';
        const source = document.createElement('div').style;
        source.color = 'red';

        slickGrid.applyFormatResultToCellNode({ text: 'a', style: source }, cellNode);
        expect(cellNode.style.cssText).toBe('height: 50px; color: red;');

        slickGrid.applyFormatResultToCellNode('b', cellNode);
        expect(cellNode.style.cssText).toBe('height: 50px;');
      });

      it('preserves CSS property priorities and custom properties from a CSSStyleDeclaration', () => {
        const source = document.createElement('div').style;
        source.setProperty('color', 'red', 'important');
        source.setProperty('--custom-color', 'blue');

        const slickGrid = mountWithFormatter((_row, _cell, value) => ({ text: value, style: source }));
        const cellNode = slickGrid.getCellNode(0, 0)!;

        expect(cellNode.style.getPropertyValue('color')).toBe('red');
        expect(cellNode.style.getPropertyPriority('color')).toBe('important');
        expect(cellNode.style.getPropertyValue('--custom-color')).toBe('blue');
      });
    });

    describe('formatter classes', () => {
      beforeEach(() => {
        const slickGrid = mount();
        const gridColumns = slickGrid.getColumns();
        gridColumns[0].formatter = (_row, _cell, value) => ({ text: value, addClasses: 'custom-cell highlighted' });
        slickGrid.setColumns(gridColumns);
      });

      it('no longer exposes the per-cell onBeforeAppendCell event', () => {
        expect((grid as any).onBeforeAppendCell).toBeUndefined();
      });

      it('adds the formatter addClasses to the cell', () => {
        expect(grid!.getCellNode(0, 0)!.classList.contains('custom-cell')).toBe(true);
      });

      it('renders the formatter text along with its classes', () => {
        expect(grid!.getCellNode(0, 0)!.textContent).toBe('Row 0');
      });

      it('returns no parent rowspan for a column without rowspans', () => {
        expect(grid!.getParentRowSpanByCell(0, 0)).toBeNull();
      });
    });
  });

  describe('row positions across virtual-scroll pages', () => {
    const columns = [
      { id: 'id', name: '#', field: 'id', width: 80 },
      { id: 'a', name: 'A', field: 'a', width: 150 },
      { id: 'b', name: 'B', field: 'b', width: 150 },
      { id: 'c', name: 'C', field: 'c', width: 150 },
    ] as Column[];
    const data = Array.from({ length: 10000 }, (_, i) => ({ id: i, a: `a${i}`, b: `b${i}`, c: `c${i}` }));
    let compared = 0;
    let drifted: string[] = [];

    beforeEach(() => {
      // jsdom cannot probe the browser's maximum CSS height; a 100k px cap makes 10k rows (250k px) page
      vi.spyOn(SlickGrid.prototype as any, 'getMaxSupportedCssHeight').mockReturnValue(100000);
      const slickGrid = createGrid(data, columns, { pinning: { columns: { left: 0 } } }, { width: 700, height: 300 });
      const internals = slickGrid as any;
      compared = 0;
      drifted = [];

      // walk finely across the first page boundaries: an offset change while rendered ranges overlap
      // is exactly the state updateRowPositions() must handle
      for (let page = 1; page <= Math.min(3, internals.n - 1); page++) {
        const yStart = Math.ceil(page * internals.ph) - 600;
        slickGrid.scrollTo(yStart);
        slickGrid.render();
        for (let step = 1; step <= 8; step++) {
          slickGrid.scrollTo(yStart + step * 150);
          slickGrid.render();
          container.querySelectorAll<HTMLElement>('.grid-canvas .slick-row-docked').forEach((rowNode) => {
            const row = Number(rowNode.dataset.row);
            compared++;
            if (topOf(rowNode) !== slickGrid.getRowTop(row)) {
              drifted.push(`row ${row}: ${topOf(rowNode)} != ${slickGrid.getRowTop(row)}`);
            }
          });
        }
      }
    });

    it('engages virtual-scroll paging', () => {
      expect((grid as any).n).toBeGreaterThan(1);
    });

    it('compares rendered rows with pinned regions at the page boundaries', () => {
      expect(compared).toBeGreaterThan(0);
    });

    it('keeps every rendered row at its getRowTop() position after paging-offset jumps', () => {
      expect(drifted).toEqual([]);
    });
  });

  describe('RowSpan stacking', () => {
    // row 1 hosts a 3-row span in the first column, so rows 2 and 3 are covered
    const data: any = Array.from({ length: 20 }, (_, id) => ({ id, title: `Task ${id}`, value: id * 10 }));
    data.getItemMetadata = (row: number) => (row === 1 ? { columns: { 0: { rowspan: 3 } } } : null);
    const columns = [
      { id: 'title', field: 'title', name: 'Title', width: 150 },
      { id: 'value', field: 'value', name: 'Value', width: 150 },
    ] as Column[];

    beforeEach(() => {
      createGrid(data, columns, { enableCellRowSpan: true }, { width: 600, height: 300 });
    });

    it('positions a row outside any RowSpan with a translateY() transform', () => {
      expect(getRowNode(0)!.style.transform).toMatch(/translateY/);
    });

    it.each([1, 2, 3])('marks the RowSpan host and covered row %i with the slick-rowspan class', (row) => {
      expect(getRowNode(row)!.classList.contains('slick-rowspan')).toBe(true);
    });

    it.each([1, 2, 3])('positions the RowSpan host and covered row %i with style.top', (row) => {
      expect(getRowNode(row)!.style.top).toBe(`${row * 25}px`);
    });

    it.each([1, 2, 3])('keeps the RowSpan host and covered row %i untransformed so it creates no stacking context', (row) => {
      expect(getRowNode(row)!.style.transform).toBe('');
    });
  });

  describe('column reorder with a docked sticky column', () => {
    const columns = Array.from({ length: 10 }, (_, c) => ({
      id: `c${c}`,
      name: `C${c}`,
      field: `c${c}`,
      width: 120,
      sticky: c === 2 ? 'both' : undefined,
    })) as Column[];
    const data = Array.from({ length: 30 }, (_, i) => {
      const item: any = { id: i };
      columns.forEach((column) => (item[column.field] = `${i}:${column.field.slice(1)}`));
      return item;
    });
    let reorderCalls = 0;

    const fireDrag = (element: HTMLElement, type: 'dragstart' | 'dragend') => {
      element.dispatchEvent(new Event(type, { bubbles: true, cancelable: true }));
    };

    beforeEach(() => {
      const slickGrid = createGrid(data, columns, { enableColumnReorder: true }, { width: 520, height: 260 });
      reorderCalls = 0;
      slickGrid.onColumnsReordered.subscribe(() => reorderCalls++);
      stubScrollExtents(slickGrid, 1200);

      // scroll far enough that the sticky column c2 leaves its natural position and docks left
      scrollViewport(slickGrid, undefined, 500);
      vi.runAllTimers();
    });

    const dropC6AfterC7 = () => {
      const c6 = grid!.getHeaderColumn('c6');
      fireDrag(c6, 'dragstart');
      c6.parentElement!.insertBefore(grid!.getHeaderColumn('c7'), c6);
      fireDrag(c6, 'dragend');
    };

    it('docks the sticky column after scrolling past its natural position', () => {
      expect(grid!.getHeaderColumn('c2').classList.contains('slick-column-sticky')).toBe(true);
    });

    it('lists the docked sticky column in the resolved left band', () => {
      expect((grid as any).dockingByColumn.get(2)?.band).toBe('left');
    });

    it('reorders two centre columns and keeps every other column in place', () => {
      dropC6AfterC7();

      expect(grid!.getColumns().map((column) => column.id)).toEqual(['c0', 'c1', 'c2', 'c3', 'c4', 'c5', 'c7', 'c6', 'c8', 'c9']);
    });

    it('triggers onColumnsReordered once for the drop', () => {
      dropC6AfterC7();

      expect(reorderCalls).toBe(1);
    });

    it('keeps the sticky column docked after the drop', () => {
      dropC6AfterC7();

      expect(grid!.getHeaderColumn('c2').classList.contains('slick-column-sticky')).toBe(true);
    });
  });
});
