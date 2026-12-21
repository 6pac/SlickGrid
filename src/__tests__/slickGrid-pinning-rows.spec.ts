import { afterEach, describe, expect, it, vi } from 'vitest';
import { Column, GridOption } from '../models';
import { SlickGrid } from '../slick.grid';
import { SlickDataView } from '../slick.dataview';

const makeColumns = (count: number, width = 100): Column[] =>
  Array.from({ length: count }, (_, index) => ({ id: `c${index}`, field: `c${index}`, name: `C${index}`, width }));
const makeRows = (count: number, columnCount: number) =>
  Array.from({ length: count }, (_, row) => {
    const item: Record<string, unknown> = { id: row };
    for (let column = 0; column < columnCount; column++) {
      item[`c${column}`] = `r${row}c${column}`;
    }
    return item;
  });

describe('SlickGrid row pinning quirks', () => {
  let grids: SlickGrid<any, Column>[] = [];
  let containers: HTMLDivElement[] = [];

  afterEach(() => {
    grids.forEach((grid) => grid.destroy(true));
    containers.forEach((container) => container.remove());
    grids = [];
    containers = [];
  });

  const createGrid = (options: GridOption, gridColumns: Column[], gridData: any, width = 700, height = 300): SlickGrid<any, Column> => {
    const container = document.createElement('div');
    container.style.width = `${width}px`;
    container.style.height = `${height}px`;
    document.body.appendChild(container);
    containers.push(container);
    const grid = new SlickGrid(container, gridData, gridColumns.map((column) => ({ ...column })) as Column[], {
      enableCellNavigation: true,
      enableColumnReorder: false,
      rowHeight: 25,
      devMode: { containerClientWidth: width },
      errorCallback: vi.fn(),
      ...options,
    });
    grids.push(grid);
    return grid;
  };

  /** jsdom has no layout: give the scroll owners the extent a browser would measure so scrolling clamps like it does there. */
  const stubScrollOwners = (grid: SlickGrid<any, Column>, size: { clientWidth?: number; clientHeight?: number }) => {
    const internals = grid as any;
    const canvasWidth = internals.getCanvasWidth();
    const canvasHeight = internals.th;
    Object.defineProperty(internals._viewportScrollContainerX, 'clientWidth', { configurable: true, value: size.clientWidth ?? 0 });
    Object.defineProperty(internals._viewportScrollContainerX, 'scrollWidth', { configurable: true, value: canvasWidth });
    Object.defineProperty(internals._viewportScrollContainerY, 'clientHeight', { configurable: true, value: size.clientHeight ?? 0 });
    Object.defineProperty(internals._viewportScrollContainerY, 'scrollHeight', { configurable: true, value: canvasHeight });
  };

  /**
   * Scrolls the proxy horizontal scroller the way the browser would, by setting its offset and firing
   * `scroll`, then runs the cell render that a horizontal scroll defers to the next frame.
   */
  const scrollHorizontally = (grid: SlickGrid<any, Column>, scrollLeft: number) => {
    const scroller = (grid as any)._viewportScrollContainerX as HTMLElement;
    scroller.scrollLeft = scrollLeft;
    scroller.dispatchEvent(new Event('scroll'));
    grid.render();
  };

  const rowNode = (grid: SlickGrid<any, Column>, row: number) =>
    grid.getContainerNode().querySelector<HTMLElement>(`.slick-row[data-row="${row}"]`);
  const cellCount = (grid: SlickGrid<any, Column>, row: number) => rowNode(grid, row)?.querySelectorAll('.slick-cell').length ?? -1;
  const pinnedText = (grid: SlickGrid<any, Column>, band: 'top' | 'bottom') =>
    grid.getContainerNode().querySelector(`.slick-docking-overlay .slick-row.slick-row-pinned-${band} .slick-cell.l1`)?.textContent ?? null;

  describe('cell cleanup in a bottom-pinned grid', () => {
    const createBottomPinnedGrid = () => {
      const grid = createGrid({ pinning: { rows: { bottom: [28, 29] } } }, makeColumns(40), makeRows(30, 40), 700, 360);
      stubScrollOwners(grid, { clientWidth: 700, clientHeight: 300 });
      return grid;
    };

    it('renders only a virtualized subset of the columns of a scrolling row', () => {
      const grid = createBottomPinnedGrid();

      expect(cellCount(grid, 3)).toBeGreaterThan(0);
      expect(cellCount(grid, 3)).toBeLessThan(40);
    });

    it('removes off-screen cells of a scrolling row after horizontal scroll round trips', () => {
      const grid = createBottomPinnedGrid();

      for (let pass = 0; pass < 3; pass++) {
        grid.scrollCellIntoView(3, 39);
        grid.render();
        grid.scrollCellIntoView(3, 0);
        grid.render();
      }

      // Without cleanup every visited column stays in the row (about 40 cells).
      expect(cellCount(grid, 3)).toBeGreaterThan(0);
      expect(cellCount(grid, 3)).toBeLessThan(20);
    });
  });

  describe('hit testing of pinned rows', () => {
    const columns: Column[] = [
      { id: 'id', field: 'id', name: '#', width: 80 },
      { id: 'a', field: 'a', name: 'A', width: 200 },
      { id: 'b', field: 'b', name: 'B', width: 200 },
    ];
    const rows = () => Array.from({ length: 8 }, (_, index) => ({ id: index, a: `a${index}`, b: `b${index}` }));
    const hitTest = (grid: SlickGrid<any, Column>, row: number, cell: number) => {
      const target = rowNode(grid, row)?.querySelector(`.slick-cell.l${cell}`);
      expect(target).toBeTruthy();
      return grid.getCellFromEvent({ target } as unknown as Event);
    };

    it('resolves a cell of a bottom-pinned row to that row', () => {
      const grid = createGrid({ pinning: { rows: { bottom: [7] } } }, columns, rows(), 700, 500);

      expect(hitTest(grid, 7, 1)).toEqual({ row: 7, cell: 1 });
    });

    it('resolves a cell of a scrolling row in a bottom-pinned grid', () => {
      const grid = createGrid({ pinning: { rows: { bottom: [7] } } }, columns, rows(), 700, 500);

      expect(hitTest(grid, 3, 1)).toEqual({ row: 3, cell: 1 });
    });

    it('resolves a cell of a scrolling row in a top-pinned grid', () => {
      const grid = createGrid({ pinning: { rows: { top: [0] } } }, columns, rows(), 700, 500);

      expect(hitTest(grid, 4, 1)).toEqual({ row: 4, cell: 1 });
    });
  });

  describe('native chrome scroll forwarding', () => {
    const forwardHeaderRowScroll = () => {
      const grid = createGrid({ showHeaderRow: true, pinning: { columns: { left: 0 } } }, makeColumns(30), makeRows(50, 30), 600, 300);
      stubScrollOwners(grid, { clientWidth: 600, clientHeight: 200 });
      scrollHorizontally(grid, 400);
      expect((grid as any).scrollLeft).toBe(400);

      // The browser reveals something inside the header-row container with a native scroll.
      const headerRow = grid.getContainerNode().querySelector<HTMLElement>('.slick-headerrow')!;
      headerRow.scrollLeft = 60;
      headerRow.dispatchEvent(new Event('scroll'));
      // The forwarded offset moves the proxy scroller, which then reports its own scroll.
      (grid as any)._viewportScrollContainerX.dispatchEvent(new Event('scroll'));
      return { grid, headerRow };
    };

    it('adds a native header-row scroll to the current proxy position', () => {
      const { grid } = forwardHeaderRowScroll();

      expect((grid as any).scrollLeft).toBe(460);
    });

    it('moves the proxy scroller to the forwarded position', () => {
      const { grid } = forwardHeaderRowScroll();

      expect((grid as any)._viewportScrollContainerX.scrollLeft).toBe(460);
    });

    it('resets the header-row container after forwarding its scroll', () => {
      const { headerRow } = forwardHeaderRowScroll();

      expect(headerRow.scrollLeft).toBe(0);
    });
  });

  describe('horizontal cell virtualization of docked rows', () => {
    const lastRow = 399;
    const scrollRight = () => {
      const grid = createGrid({ pinning: { rows: { top: [0], bottom: [lastRow] } } }, makeColumns(40), makeRows(400, 40), 600, 300);
      stubScrollOwners(grid, { clientWidth: 600, clientHeight: 250 });
      scrollHorizontally(grid, 1500);
      scrollHorizontally(grid, 3000);
      return grid;
    };

    it('scrolls the grid right', () => {
      expect((scrollRight() as any).scrollLeft).toBe(3000);
    });

    it.each([
      ['top-pinned row', 0],
      ['bottom-pinned row outside the vertical range', lastRow],
      ['scrolling row', 5],
    ])('renders a cell of a newly visible column in the %s', (_label, row) => {
      expect(scrollRight().getCellNode(row, 32)).toBeTruthy();
    });

    it.each([
      ['top-pinned row', 0],
      ['bottom-pinned row outside the vertical range', lastRow],
      ['scrolling row', 5],
    ])('removes the cell of an off-screen column from the %s', (_label, row) => {
      expect(scrollRight().getCellNode(row, 2)).toBeFalsy();
    });

    it.each([
      ['top-pinned row', 0],
      ['bottom-pinned row', lastRow],
    ])('keeps the cell count of the %s bounded', (_label, row) => {
      const count = cellCount(scrollRight(), row);

      expect(count).toBeGreaterThan(0);
      expect(count).toBeLessThan(40);
    });
  });

  describe('point hit testing through the rendered docking layout', () => {
    // Points are canvas-relative, as CellRangeSelector supplies them. The canvas is translated by the
    // proxy scroll offset and scrolled vertically by the viewport, so a docked cell at a fixed viewport
    // position has a canvas coordinate that moves with the scroll offsets.
    const scrollTop = 150;
    const scrollLeft = 300;
    const createScrolledGrid = () => {
      // `left: 1` is an inclusive boundary, so columns 0 and 1 are pinned left; column 11 is pinned right.
      const grid = createGrid(
        { pinning: { columns: { left: 1, right: 1 }, rows: { top: [0, 2], bottom: [199] } } },
        makeColumns(12, 110),
        makeRows(200, 12),
        520,
        300
      );
      const internals = grid as any;
      stubScrollOwners(grid, { clientWidth: 520, clientHeight: 250 });
      scrollHorizontally(grid, scrollLeft);
      internals._viewportScrollContainerY.scrollTop = scrollTop;
      internals._viewportScrollContainerY.dispatchEvent(new Event('scroll'));
      grid.render();
      return grid;
    };
    /** Canvas x of a point 6px inside a column of the center band, at its natural (scrolling) position. */
    const centerX = (grid: SlickGrid<any, Column>, cell: number) => (grid as any).dockingLayout.leftBaseWidth + (grid as any).columnPosLeft[cell] + 6;
    /** Canvas y of a point 6px inside a scrolling row. */
    const flowY = (grid: SlickGrid<any, Column>, row: number) => (grid as any).getRenderedRowTop(row) + 6;

    it('scrolls the grid down and to the right', () => {
      const grid = createScrolledGrid();

      expect([(grid as any).scrollLeft, (grid as any).scrollTop]).toEqual([scrollLeft, scrollTop]);
    });

    it.each([0, 1])('resolves left-pinned column %i at the leading viewport edge while scrolled right', (cell) => {
      const grid = createScrolledGrid();

      expect(grid.getCellFromPoint(scrollLeft + cell * 110 + 6, flowY(grid, 8))).toEqual({ row: 8, cell });
    });

    it('resolves the right-pinned column at the trailing viewport edge while scrolled right', () => {
      const grid = createScrolledGrid();
      const viewportWidth = (grid as any).getViewportInnerWidth();

      expect(grid.getCellFromPoint(scrollLeft + viewportWidth - 110 + 6, flowY(grid, 8))).toEqual({ row: 8, cell: 11 });
    });

    it('resolves top-pinned row 0 at the top of the scrolled viewport', () => {
      const grid = createScrolledGrid();

      expect(grid.getCellFromPoint(centerX(grid, 5), scrollTop + 6)).toEqual({ row: 0, cell: 5 });
    });

    it('resolves non-contiguous top-pinned row 2 below row 0 in the top band', () => {
      const grid = createScrolledGrid();

      expect(grid.getCellFromPoint(centerX(grid, 5), scrollTop + 25 + 6)).toEqual({ row: 2, cell: 5 });
    });

    it('resolves bottom-pinned row 199 at the bottom of the scrolled viewport', () => {
      const grid = createScrolledGrid();

      expect(grid.getCellFromPoint(centerX(grid, 5), scrollTop + 250 - 25 + 6)).toEqual({ row: 199, cell: 5 });
    });

    it('resolves a scrolling row shifted by the non-contiguous top pin', () => {
      const grid = createScrolledGrid();

      expect(grid.getCellFromPoint(centerX(grid, 5), flowY(grid, 9))).toEqual({ row: 9, cell: 5 });
    });

    it('resolves a left-pinned cell of a scrolling row', () => {
      const grid = createScrolledGrid();

      expect(grid.getCellFromPoint(scrollLeft + 6, flowY(grid, 9))).toEqual({ row: 9, cell: 0 });
    });

    it('resolves a row that is not rendered from geometry alone', () => {
      const grid = createScrolledGrid();

      expect(rowNode(grid, 120)).toBeNull();
      expect(grid.getCellFromPoint(centerX(grid, 5), flowY(grid, 120))).toEqual({ row: 120, cell: 5 });
    });
  });

  describe('chrome cell lifecycle when pinning is toggled at runtime', () => {
    const columnCount = 4;
    const createPlainGrid = () => {
      const grid = createGrid({ showHeaderRow: true, createFooterRow: true, showFooterRow: true }, makeColumns(columnCount, 120), makeRows(30, 4), 600, 250);
      const counts = { headerDestroy: 0, headerRowDestroy: 0, footerDestroy: 0, headerRendered: 0, headerRowRendered: 0, footerRendered: 0 };
      grid.onBeforeHeaderCellDestroy.subscribe((_e, args) => args.column && counts.headerDestroy++);
      grid.onBeforeHeaderRowCellDestroy.subscribe((_e, args) => args.column && counts.headerRowDestroy++);
      grid.onBeforeFooterRowCellDestroy.subscribe((_e, args) => args.column && counts.footerDestroy++);
      grid.onHeaderCellRendered.subscribe(() => counts.headerRendered++);
      grid.onHeaderRowCellRendered.subscribe(() => counts.headerRowRendered++);
      grid.onFooterRowCellRendered.subscribe(() => counts.footerRendered++);
      const reset = () => Object.keys(counts).forEach((key) => (counts[key as keyof typeof counts] = 0));
      return { grid, counts, reset };
    };
    const enablePinning = () => {
      const setup = createPlainGrid();
      setup.reset();
      setup.grid.setOptions({ pinning: { columns: { left: 0 } } });
      return setup;
    };
    const disablePinning = () => {
      const setup = enablePinning();
      setup.reset();
      setup.grid.setOptions({ pinning: undefined });
      return setup;
    };

    it.each([
      ['header', 'headerDestroy'],
      ['header-row', 'headerRowDestroy'],
      ['footer', 'footerDestroy'],
    ] as const)('announces each %s cell once before enabling pinning rebuilds the chrome', (_label, key) => {
      expect(enablePinning().counts[key]).toBe(columnCount);
    });

    it.each([
      ['header', 'headerRendered'],
      ['header-row', 'headerRowRendered'],
      ['footer', 'footerRendered'],
    ] as const)('renders each %s cell again after enabling pinning', (_label, key) => {
      expect(enablePinning().counts[key]).toBe(columnCount);
    });

    it('creates the center header and footer docking regions when pinning is enabled', () => {
      const { grid } = enablePinning();

      expect(grid.getContainerNode().querySelector('.slick-header-columns-center')).toBeTruthy();
      expect(grid.getContainerNode().querySelector('.slick-footerrow-columns-center')).toBeTruthy();
    });

    it('moves the pinned header into the left docking region', () => {
      const { grid } = enablePinning();

      expect(grid.getContainerNode().querySelector('.slick-header-columns-left .slick-header-column[data-id="c0"]')).toBeTruthy();
    });

    it.each([
      ['header', 'headerDestroy'],
      ['footer', 'footerDestroy'],
    ] as const)('announces each %s cell once before removing pinning rebuilds the chrome', (_label, key) => {
      expect(disablePinning().counts[key]).toBe(columnCount);
    });

    it('removes the docking chrome regions when pinning is removed', () => {
      const { grid } = disablePinning();

      expect(grid.getContainerNode().querySelector('.slick-header-columns-center')).toBeNull();
      expect(grid.getContainerNode().querySelector('.slick-docking-chrome')).toBeNull();
    });
  });

  describe('pinned-row boundary', () => {
    const columns: Column[] = [
      { id: 'id', field: 'id', name: '#', width: 80 },
      { id: 'a', field: 'a', name: 'A', width: 200 },
      { id: 'b', field: 'b', name: 'B', width: 200 },
    ];
    const rows = () => Array.from({ length: 1000 }, (_, index) => ({ id: index, a: `a${index}`, b: `b${index}` }));
    const createTopPinnedGrid = () => {
      const grid = createGrid({ pinning: { rows: { top: [0, 1, 2] } } }, columns, rows());
      stubScrollOwners(grid, { clientWidth: 700, clientHeight: 250 });
      return grid;
    };
    const createBottomPinnedGrid = () => {
      const grid = createGrid({ pinning: { rows: { bottom: [997, 998, 999] } } }, columns, rows());
      stubScrollOwners(grid, { clientWidth: 700, clientHeight: 250 });
      return grid;
    };
    const rowsWithClass = (grid: SlickGrid<any, Column>, className: string) =>
      Array.from(grid.getContainerNode().querySelectorAll<HTMLElement>(`.slick-row.${className}`))
        .map((node) => Number(node.dataset.row))
        .sort((a, b) => a - b);

    it('marks exactly the configured top rows as pinned to the top', () => {
      expect(rowsWithClass(createTopPinnedGrid(), 'slick-row-pinned-top')).toEqual([0, 1, 2]);
    });

    it('marks exactly the configured bottom rows as pinned to the bottom', () => {
      expect(rowsWithClass(createBottomPinnedGrid(), 'slick-row-pinned-bottom')).toEqual([997, 998, 999]);
    });

    it('returns the canvas that contains the first scrollable row', () => {
      const grid = createTopPinnedGrid();

      expect(grid.getCanvasNode(0, 3)).toBe(rowNode(grid, 3)?.closest('.grid-canvas'));
    });

    it('scrolls the last scrollable row above the bottom band into view', () => {
      const grid = createBottomPinnedGrid();

      grid.scrollRowIntoView(996);

      expect(grid.getViewport().top).toBeGreaterThan(0);
    });

    it('evicts the first scrollable row after a far scroll', () => {
      const grid = createTopPinnedGrid();

      grid.scrollRowIntoView(600);
      grid.render();

      expect(grid.getRowCache()[3]).toBeUndefined();
    });

    it('keeps a pinned top row cached after a far scroll', () => {
      const grid = createTopPinnedGrid();

      grid.scrollRowIntoView(600);
      grid.render();

      expect(grid.getRowCache()[0]).toBeDefined();
    });
  });

  describe('row references and pinning removal', () => {
    const columns: Column[] = [
      { id: 'id', field: 'id', name: 'Id', width: 80 },
      { id: 'a', field: 'a', name: 'A', width: 200 },
    ];
    const rows = () => Array.from({ length: 40 }, (_, index) => ({ id: index, a: `row-${index}` }));
    const createDataViewGrid = () => {
      const dataView = new SlickDataView({});
      dataView.setItems(rows());
      const grid = createGrid({ pinning: { rows: { top: [{ id: 5 }], bottom: [{ id: 0 }] } } }, columns, dataView, 600, 250);
      dataView.onRowsChanged.subscribe((_e, args) => {
        grid.invalidateRows(args.rows);
        grid.render();
      });
      dataView.onRowCountChanged.subscribe(() => {
        grid.updateRowCount();
        grid.render();
      });
      return { grid, dataView };
    };
    const sortDescending = () => {
      const setup = createDataViewGrid();
      setup.dataView.sort((x, y) => y.id - x.id, true);
      setup.grid.invalidateAllRows();
      setup.grid.render();
      return setup;
    };
    const clearPinningWithNull = () => {
      const { grid } = createDataViewGrid();
      grid.setOptions({ pinning: null as any });
      return grid;
    };

    it('pins the row with dataset id 5 to the top', () => {
      expect(pinnedText(createDataViewGrid().grid, 'top')).toBe('row-5');
    });

    it('pins the row with the falsy dataset id 0 to the bottom', () => {
      expect(pinnedText(createDataViewGrid().grid, 'bottom')).toBe('row-0');
    });

    it('keeps the { id: 5 } top pin on its item after a descending sort', () => {
      expect(pinnedText(sortDescending().grid, 'top')).toBe('row-5');
    });

    it('keeps the { id: 0 } bottom pin on its item after a descending sort', () => {
      expect(pinnedText(sortDescending().grid, 'bottom')).toBe('row-0');
    });

    it('treats a plain number as a row index rather than an id', () => {
      const { grid } = sortDescending();

      grid.setOptions({ pinning: { rows: { top: [0], bottom: [] } } });

      expect(pinnedText(grid, 'top')).toBe('row-39');
    });

    it('removes the docking overlay when pinning is set to null', () => {
      expect(clearPinningWithNull().getContainerNode().querySelector('.slick-docking-overlay')).toBeNull();
    });

    it('removes the proxy horizontal scroller when pinning is set to null', () => {
      expect(clearPinningWithNull().getContainerNode().querySelector('.slick-docking-horizontal-scroller')).toBeNull();
    });

    it('clears the pinning option when it is set to null', () => {
      expect(clearPinningWithNull().getOptions().pinning).toBeUndefined();
    });

    it('creates the docking overlay again when pinning is re-enabled after null', () => {
      const grid = clearPinningWithNull();

      grid.setOptions({ pinning: { rows: { top: [0] } } });

      expect(grid.getContainerNode().querySelector('.slick-docking-overlay')).toBeTruthy();
    });

    it('removes the docking overlay when pinning is set to undefined', () => {
      const grid = clearPinningWithNull();
      grid.setOptions({ pinning: { rows: { top: [0] } } });

      grid.setOptions({ pinning: undefined });

      expect(grid.getContainerNode().querySelector('.slick-docking-overlay')).toBeNull();
    });

    it('accepts null sticky rows as empty sticky row lists', () => {
      const { grid } = createDataViewGrid();

      grid.setOptions({ stickyRows: null as any });

      expect(grid.getOptions().stickyRows?.top).toEqual([]);
    });

    describe('sticky row inside a permanent bottom row', () => {
      const viewportHeight = 200;
      const createStickyBottomGrid = () => {
        const grid = createGrid({ pinning: { rows: { bottom: [39] } }, stickyRows: { bottom: [20] } }, columns, rows(), 600, 250);
        stubScrollOwners(grid, { clientWidth: 600, clientHeight: viewportHeight });
        grid.invalidateAllRows();
        grid.render();
        return grid;
      };
      const overlayRowTop = (grid: SlickGrid<any, Column>, row: number) => {
        const node = grid.getContainerNode().querySelector<HTMLElement>(`.slick-docking-overlay .slick-row[data-row="${row}"]`);
        return Number(/translateY\((-?[\d.]+)px\)/.exec(node?.style.transform ?? '')?.[1]);
      };

      it('docks sticky row 20, below the fold, in the bottom band', () => {
        const grid = createStickyBottomGrid();

        expect(grid.getContainerNode().querySelector('.slick-docking-overlay .slick-row-pinned-bottom[data-row="20"]')).toBeTruthy();
      });

      it('marks the inner sticky row as the bottom band edge', () => {
        const grid = createStickyBottomGrid();

        expect(grid.getContainerNode().querySelector<HTMLElement>('.slick-docking-overlay .slick-row-pinned-bottom-edge')?.dataset.row).toBe('20');
      });

      it('anchors the permanent row at the bottom edge of the viewport', () => {
        expect(overlayRowTop(createStickyBottomGrid(), 39)).toBe(viewportHeight - 25);
      });

      it('stacks the sticky row directly above the permanent row', () => {
        const grid = createStickyBottomGrid();

        expect(overlayRowTop(grid, 20)).toBe(overlayRowTop(grid, 39) - 25);
      });
    });
  });

  describe('empty row pinning', () => {
    const columns: Column[] = [
      { id: 'id', field: 'id', name: '#', width: 80 },
      { id: 'a', field: 'a', name: 'A', width: 200 },
    ];
    const rows = () => Array.from({ length: 12 }, (_, index) => ({ id: index, a: `a${index}` }));

    it.each(['top', 'bottom'] as const)('keeps the rows in the live canvas with an empty %s array', (band) => {
      const grid = createGrid({ pinning: { rows: { [band]: [] } } }, columns, rows(), 700, 220);

      expect(grid.getContainerNode().querySelectorAll('.grid-canvas .slick-row').length).toBeGreaterThan(0);
    });

    it.each(['top', 'bottom'] as const)('creates no docking overlay with an empty %s array', (band) => {
      const grid = createGrid({ pinning: { rows: { [band]: [] } } }, columns, rows(), 700, 220);

      expect(grid.getContainerNode().querySelector('.slick-docking-overlay')).toBeNull();
    });
  });

  describe('unresolved row references', () => {
    const columns: Column[] = [
      { id: 'id', field: 'id', name: 'Id', width: 120 },
      { id: 'a', field: 'a', name: 'A', width: 200 },
    ];
    const rows = (count: number) => Array.from({ length: count }, (_, index): { id: number | string; a: string } => ({ id: index, a: `row-${index}` }));
    const scrollVertically = (grid: SlickGrid<any, Column>, steps: number) => {
      const viewport = grid.getViewportNode() as HTMLElement;
      for (let step = 1; step <= steps; step++) {
        viewport.scrollTop = step * 50;
        viewport.dispatchEvent(new Event('scroll'));
      }
    };

    describe('in a plain array', () => {
      const createArrayGrid = () => {
        const items = rows(1000);
        const grid = createGrid({ pinning: { rows: { top: ['pending-row'], bottom: [{ id: 'pending-too' }] } } }, columns, items, 600, 250);
        const findIndex = vi.spyOn(grid.getDataProvider(), 'rowIndexFromKey');
        stubScrollOwners(grid, { clientWidth: 600, clientHeight: 200 });
        findIndex.mockClear();
        return { grid, items, findIndex };
      };
      const resolveTopReference = () => {
        const setup = createArrayGrid();
        setup.items[2].id = 'pending-row';
        setup.findIndex.mockClear();
        setup.grid.invalidateRows([2]);
        setup.grid.render();
        return setup;
      };
      const resolveBothReferences = () => {
        const setup = resolveTopReference();
        setup.items[7].id = 'pending-too';
        setup.grid.invalidateAllRows();
        setup.grid.render();
        setup.findIndex.mockClear();
        return setup;
      };

      it('does not search the data for missing ids while scrolling', () => {
        const { grid, findIndex } = createArrayGrid();

        scrollVertically(grid, 60);

        expect(findIndex).not.toHaveBeenCalled();
      });

      it('pins nothing to the top while its id is missing', () => {
        expect(pinnedText(createArrayGrid().grid, 'top')).toBeNull();
      });

      it('pins nothing to the bottom while its id is missing', () => {
        expect(pinnedText(createArrayGrid().grid, 'bottom')).toBeNull();
      });

      it('looks the references up again after a row invalidation', () => {
        const { findIndex } = resolveTopReference();

        expect(findIndex.mock.calls.length).toBeGreaterThanOrEqual(1);
        expect(findIndex.mock.calls.length).toBeLessThanOrEqual(4);
      });

      it('pins the row of a plain string id once that id exists', () => {
        expect(pinnedText(resolveTopReference().grid, 'top')).toBe('row-2');
      });

      it('pins the row of an { id } reference once that id exists', () => {
        expect(pinnedText(resolveBothReferences().grid, 'bottom')).toBe('row-7');
      });

      it('does not search the data again while scrolling once the references resolve', () => {
        const { grid, findIndex } = resolveBothReferences();

        scrollVertically(grid, 20);

        expect(findIndex).not.toHaveBeenCalled();
      });
    });

    describe('in a DataView', () => {
      const createDataViewGrid = () => {
        const dataView = new SlickDataView({});
        dataView.setItems(rows(1000));
        const getRowById = vi.spyOn(dataView, 'getRowById');
        const grid = createGrid({ pinning: { rows: { top: [{ id: 5000 }] } } }, columns, dataView, 600, 250);
        dataView.onRowsChanged.subscribe((_e, args) => {
          grid.invalidateRows(args.rows);
          grid.render();
        });
        dataView.onRowCountChanged.subscribe(() => {
          grid.updateRowCount();
          grid.render();
        });
        stubScrollOwners(grid, { clientWidth: 600, clientHeight: 200 });
        getRowById.mockClear();
        return { grid, dataView, getRowById };
      };

      it('does not ask the DataView for the missing id while scrolling', () => {
        const { grid, getRowById } = createDataViewGrid();

        scrollVertically(grid, 60);

        expect(getRowById).not.toHaveBeenCalled();
      });

      it('pins nothing while the id is missing', () => {
        expect(pinnedText(createDataViewGrid().grid, 'top')).toBeNull();
      });

      it('pins the row once the DataView has the id', () => {
        const { grid, dataView } = createDataViewGrid();

        dataView.addItem({ id: 5000, a: 'late' });

        expect(pinnedText(grid, 'top')).toBe('late');
      });
    });
  });

  describe('bottom-pinned row in the middle of the data', () => {
    it('places the following scrolling row directly after the preceding one, without a slot for the pinned row', () => {
      const grid = createGrid({ pinning: { rows: { bottom: [10] } } }, makeColumns(3), makeRows(60, 3), 600, 250);
      const internals = grid as any;

      expect(internals.getRenderedRowTop(11)).toBe(internals.getRenderedRowTop(9) + internals.getRowHeight(9));
    });
  });
});
