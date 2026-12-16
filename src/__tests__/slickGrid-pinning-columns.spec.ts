import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Column, GridOption } from '../models';
import { SlickGrid } from '../slick.grid';

const makeColumns = (
  count: number,
  width: number,
  extra: (index: number) => Partial<Column> | null = () => null,
): Column[] =>
  Array.from({ length: count }, (_, index) => ({
    id: `c${index}`,
    name: `C${index}`,
    field: `c${index}`,
    width,
    ...extra(index),
  }));

const makeData = (gridColumns: Column[], rows: number) =>
  Array.from({ length: rows }, (_, row) => {
    const item: Record<string, unknown> = { id: row };
    gridColumns.forEach(
      (column) => (item[column.field] = `${row}.${column.field}`),
    );
    return item;
  });

describe('SlickGrid column pinning in a sized container', () => {
  let grid: SlickGrid<any, Column> | undefined;
  let container: HTMLDivElement;

  afterEach(() => {
    grid?.destroy(true);
    grid = undefined;
    container?.remove();
  });

  /** jsdom has no layout, so the container reports the width the grid measures and an inline height. */
  const createGrid = (
    width: number,
    gridColumns: Column[],
    options: GridOption = {},
    { rows = 30, height = 300 }: { rows?: number; height?: number } = {},
  ): SlickGrid<any, Column> => {
    container = document.createElement('div');
    container.style.width = `${width}px`;
    container.style.height = `${height}px`;
    document.body.appendChild(container);
    Object.defineProperty(container, 'clientWidth', {
      configurable: true,
      value: width,
    });
    grid = new SlickGrid(container, makeData(gridColumns, rows), gridColumns, {
      enableCellNavigation: true,
      enableColumnReorder: false,
      rowHeight: 25,
      errorCallback: vi.fn(),
      ...options,
    });
    return grid;
  };

  const pinnedIds = (
    slickGrid: SlickGrid<any, Column>,
    side: 'left' | 'right',
  ) =>
    slickGrid
      .getPinnedColumns(side)
      .map((column) => column.id)
      .sort();

  /** jsdom neither sizes nor clamps a scroll container, so give it the extents a browser would. */
  const stubScrollExtents = (
    element: HTMLElement,
    extents: {
      scrollWidth?: number;
      clientWidth?: number;
      scrollHeight?: number;
      clientHeight?: number;
    },
  ) =>
    Object.entries(extents).forEach(([property, value]) =>
      Object.defineProperty(element, property, { configurable: true, value }),
    );

  const scrollElement = (
    element: HTMLElement,
    position: { left?: number; top?: number },
  ) => {
    if (position.left !== undefined) {
      element.scrollLeft = position.left;
    }
    if (position.top !== undefined) {
      element.scrollTop = position.top;
    }
    element.dispatchEvent(new Event('scroll'));
  };

  /** Horizontal scrolls and sticky layouts render on the next animation frame. */
  const nextFrame = () => new Promise((resolve) => setTimeout(resolve, 50));

  describe('pinning option contracts', () => {
    describe('a pin that would leave the centre band no width', () => {
      // 300px pinned left plus a 300px column in a 600px grid leaves nothing for the centre band.
      const createFullGrid = (lastWidth: number) => {
        const errorCallback = vi.fn();
        const slickGrid = createGrid(
          600,
          makeColumns(6, 100, (index) =>
            index === 0
              ? { width: 300, pinned: 'left' }
              : index === 5
                ? { width: lastWidth }
                : null,
          ),
          { errorCallback },
        );
        slickGrid.setColumnPinning('c5', 'right');
        return { slickGrid, errorCallback };
      };

      it('reports the rejection through the error callback', () => {
        const { errorCallback } = createFullGrid(300);

        expect(errorCallback).toHaveBeenCalledExactlyOnceWith(
          '[SlickGrid] Cannot pin these columns because they exceed the available grid width.',
        );
      });

      it('leaves the rejected column unpinned', () => {
        const { slickGrid } = createFullGrid(300);

        expect(pinnedIds(slickGrid, 'right')).toEqual([]);
      });

      it('accepts a pin that leaves a 1px centre band', () => {
        const { slickGrid } = createFullGrid(299);

        expect(pinnedIds(slickGrid, 'right')).toEqual(['c5']);
      });

      it('reports no error for a pin that leaves a 1px centre band', () => {
        const { errorCallback } = createFullGrid(299);

        expect(errorCallback).not.toHaveBeenCalled();
      });
    });

    describe('a rejected setColumns() request', () => {
      const renamed = (gridColumns: Column[]) =>
        gridColumns.map((column) => ({
          ...column,
          id: `n${String(column.id).slice(1)}`,
        }));
      // The rejected request carries a `pinned` flag of its own on n0; that flag belongs to the request only.
      const rejectedColumns = () =>
        renamed(
          makeColumns(6, 100, (index) =>
            index === 0
              ? { width: 400, pinned: 'right' }
              : index === 1
                ? { width: 400 }
                : null,
          ),
        );

      const createRejectedGrid = () => {
        const slickGrid = createGrid(600, makeColumns(6, 100), {
          pinning: { columns: { left: 1 } },
        });
        const accepted = slickGrid.setColumns(rejectedColumns());
        return { slickGrid, accepted };
      };

      /** Replaces the columns through the option, then clears the option. */
      const replaceThenClear = (
        slickGrid: SlickGrid<any, Column>,
        clear = true,
      ) => {
        slickGrid.setOptions({ pinning: { columns: { left: 0 } } });
        slickGrid.setColumns(renamed(makeColumns(6, 100)));
        if (clear) {
          slickGrid.setOptions({ pinning: undefined });
        }
      };

      it('returns false when the pins exceed the grid width', () => {
        const { accepted } = createRejectedGrid();

        expect(accepted).toBe(false);
      });

      it('keeps the current columns', () => {
        const { slickGrid } = createRejectedGrid();

        expect(slickGrid.getColumns()[0].id).toBe('c0');
      });

      it('pins the replacement column from the option on a later setColumns()', () => {
        const { slickGrid } = createRejectedGrid();
        replaceThenClear(slickGrid, false);

        expect(pinnedIds(slickGrid, 'left')).toEqual(['n0']);
      });

      it('leaves the column unpinned once the option is cleared', () => {
        const { slickGrid } = createRejectedGrid();
        replaceThenClear(slickGrid);

        expect(slickGrid.getColumns()[0].pinned).toBeNull();
      });

      it('leaves no right pin behind from the rejected request', () => {
        const { slickGrid } = createRejectedGrid();
        replaceThenClear(slickGrid);

        expect(pinnedIds(slickGrid, 'right')).toEqual([]);
      });
    });

    describe('an interactive pin added with setColumnPinning()', () => {
      const createPinnedGrid = () => {
        const slickGrid = createGrid(900, makeColumns(8, 100), {
          pinning: { columns: { left: 1 } },
        });
        slickGrid.setColumnPinning('c5', 'left');
        return slickGrid;
      };

      it('pins the column beside the option boundary', () => {
        const slickGrid = createPinnedGrid();

        expect(pinnedIds(slickGrid, 'left')).toEqual(['c0', 'c1', 'c5']);
      });

      it('keeps the same columns pinned after a reorder', () => {
        const slickGrid = createPinnedGrid();
        slickGrid.setColumns(slickGrid.getColumns().slice().reverse());

        expect(pinnedIds(slickGrid, 'left')).toEqual(['c0', 'c1', 'c5']);
      });

      it('can be removed after a reorder', () => {
        const slickGrid = createPinnedGrid();
        slickGrid.setColumns(slickGrid.getColumns().slice().reverse());
        slickGrid.setColumnPinning('c5', null);

        expect(pinnedIds(slickGrid, 'left')).toEqual(['c0', 'c1']);
      });
    });
  });

  // The canvas width does not change while c0 or c1 shrinks: the rendered width stays at the
  // viewport width. The filter, footer and body cells and the row's band template must still
  // follow the drag rather than wait for mouseup.
  describe.each([
    ['c0', false],
    ['c1', false],
    ['c0', true],
    ['c1', true],
  ])('dragging the resize handle of %s (rtl=%s)', (columnId, rtl) => {
    const columnIndex = Number(columnId.slice(1));
    // A right-to-left grid shrinks a column when its handle moves to the right.
    const shrink = rtl ? 20 : -20;

    const createResizeGrid = () => {
      const slickGrid = createGrid(
        700,
        makeColumns(5, 80, () => ({ minWidth: 30 })),
        {
          rtl,
          showHeaderRow: true,
          headerRowHeight: 30,
          createFooterRow: true,
          showFooterRow: true,
          footerRowHeight: 25,
          pinning: { columns: { left: ['c0'], right: ['c4'] } },
        },
      );
      // The resize starts from each header's rendered width, which jsdom reports as 0.
      slickGrid.getColumns().forEach((column) => {
        Object.defineProperty(
          slickGrid.getHeaderColumn(column.id),
          'offsetWidth',
          { configurable: true, get: () => column.width },
        );
      });
      return slickGrid;
    };

    const mouse = (type: string, target: HTMLElement, pageX: number) => {
      const event = new MouseEvent(type, {
        bubbles: true,
        cancelable: true,
        clientX: pageX,
        button: 0,
      });
      Object.defineProperty(event, 'pageX', { value: pageX });
      target.dispatchEvent(event);
    };

    const startDrag = (slickGrid: SlickGrid<any, Column>) => {
      const handle = slickGrid
        .getHeaderColumn(columnId)
        .querySelector<HTMLElement>('.slick-resizable-handle')!;
      mouse('mousedown', handle, 200);
      mouse('mousemove', document.body, 200 + shrink);
    };

    const endDrag = () => mouse('mouseup', document.body, 200 + shrink);

    // The drag listens on the body until mouseup, so finish it before the grid is destroyed.
    afterEach(() => endDrag());

    const row = () =>
      container.querySelector<HTMLElement>('.slick-row[data-row="1"]')!;

    /** A cell's width is its band region's width less its start and end column rules, which follow the inline axis. */
    const bodyCellWidth = (slickGrid: SlickGrid<any, Column>) => {
      const cell = row().querySelector<HTMLElement>(
        `.slick-cell.l${columnIndex}`,
      )!;
      const rules = (slickGrid as any).getColumnCssRules(columnIndex);
      const start = parseFloat(rules.left.style[rtl ? 'right' : 'left']);
      const end = parseFloat(rules.right.style[rtl ? 'left' : 'right']);
      return parseFloat(cell.parentElement!.style.width) - start - end;
    };

    it('changes the column width', () => {
      const slickGrid = createResizeGrid();
      startDrag(slickGrid);

      expect(slickGrid.getColumns()[columnIndex].width).toBe(60);
    });

    it('sizes the filter cell to the new width during the drag', () => {
      const slickGrid = createResizeGrid();
      startDrag(slickGrid);

      expect(slickGrid.getHeaderRowColumn(columnId).style.width).toBe('60px');
    });

    it('sizes the footer cell to the new width during the drag', () => {
      const slickGrid = createResizeGrid();
      startDrag(slickGrid);

      expect(slickGrid.getFooterRowColumn(columnId).style.width).toBe('60px');
    });

    it('sizes the body cell to the new width during the drag', () => {
      const slickGrid = createResizeGrid();
      startDrag(slickGrid);

      expect(bodyCellWidth(slickGrid)).toBe(60);
    });

    it("updates the row's band template during the drag", () => {
      const slickGrid = createResizeGrid();
      startDrag(slickGrid);

      expect(row().style.gridTemplateColumns).toBe(
        columnIndex === 0 ? '60px 560px 80px' : '80px 540px 80px',
      );
    });

    it('keeps the filter, footer and body cells at the new width after the drop', () => {
      const slickGrid = createResizeGrid();
      startDrag(slickGrid);
      endDrag();

      expect([
        slickGrid.getHeaderRowColumn(columnId).style.width,
        slickGrid.getFooterRowColumn(columnId).style.width,
        bodyCellWidth(slickGrid),
      ]).toEqual(['60px', '60px', 60]);
    });
  });

  // A permanently pinned column stays in its band whatever its `sticky` flag says; the flag alone
  // must not route any part of it onto the sticky transform path.
  describe('a sticky flag on a pinned column', () => {
    const forms: Array<[string, () => SlickGrid<any, Column>]> = [
      [
        'the boundary form of pinning.columns',
        () =>
          createGrid(
            700,
            makeColumns(24, 100, (index) =>
              index === 1 ? { sticky: true } : null,
            ),
            { showHeaderRow: true, pinning: { columns: { left: 1 } } },
          ),
      ],
      [
        'column-level pins',
        () =>
          createGrid(
            700,
            makeColumns(24, 100, (index) =>
              index === 0
                ? { pinned: 'left' }
                : index === 1
                  ? { pinned: 'left', sticky: true }
                  : null,
            ),
            { showHeaderRow: true },
          ),
      ],
      [
        'a runtime pin',
        () => {
          const slickGrid = createGrid(
            700,
            makeColumns(24, 100, (index) =>
              index === 1 ? { sticky: true } : null,
            ),
            {
              showHeaderRow: true,
              pinning: { columns: { left: 0 } },
            },
          );
          slickGrid.setColumnPinning('c1', 'left');
          return slickGrid;
        },
      ],
    ];

    it.each(forms)('puts c0 and c1 in the left band with %s', (_, create) => {
      const slickGrid = create();

      expect(pinnedIds(slickGrid, 'left')).toEqual(['c0', 'c1']);
    });

    // The boundary and runtime forms are covered by slickGrid-pinning.spec.ts.
    describe('with column-level pins', () => {
      const create = forms[1][1];
      const bodyCell = () =>
        container.querySelector<HTMLElement>(
          '.slick-row[data-row="3"] .slick-cell.l1',
        )!;

      it('renders the body cell in the pinned-left region', () => {
        create();

        expect(
          bodyCell().parentElement!.classList.contains(
            'slick-pinned-left-cells',
          ),
        ).toBe(true);
      });

      it('marks the body cell with slick-cell-pinned-left', () => {
        create();

        expect(bodyCell().classList.contains('slick-cell-pinned-left')).toBe(
          true,
        );
      });

      it('marks the header with slick-column-pinned-left', () => {
        const slickGrid = create();

        expect(
          slickGrid
            .getHeaderColumn('c1')
            .classList.contains('slick-column-pinned-left'),
        ).toBe(true);
      });

      it('marks the filter cell with slick-column-pinned-left', () => {
        const slickGrid = create();

        expect(
          slickGrid
            .getHeaderRowColumn('c1')
            .classList.contains('slick-column-pinned-left'),
        ).toBe(true);
      });

      it('keeps the column off the sticky transform path', () => {
        const slickGrid = create();

        expect((slickGrid as any).isStickyTransformColumn(1)).toBe(false);
      });
    });
  });

  // The proxy scrollbar is the grid's one horizontal scroll path, and it positions docked rows and
  // chrome. Pinning can be configured without it (setOptions() with suppressColumnSet skips the lazy
  // creation in setColumns()), so nothing may render as docked until it exists.
  describe('docked elements and the proxy scroll owner', () => {
    // The grid options of examples/example-pinning-columns-and-rows.html.
    const createPinningExampleGrid = () =>
      createGrid(
        800,
        [40, 80, 80, 80, 80, 80, 80, 80, 80, 80, 80].map((width, index) => ({
          id: `c${index}`,
          name: `C${index}`,
          field: `c${index}`,
          width,
        })),
        {
          editable: true,
          enableAddRow: false,
          forceFitColumns: false,
          headerRowHeight: 35,
          topPanelHeight: 25,
          pinning: {
            columns: { left: 2, right: 1 },
            rows: { top: [0, 1], bottom: [499] },
          },
          showHeaderRow: true,
          syncColumnCellResize: false,
        },
        { rows: 500, height: 350 },
      );
    // The grid options of examples/example1-simple.html.
    const createSimpleExampleGrid = () =>
      createGrid(
        600,
        [80, 80, 90, 80, 80, 90].map((width, index) => ({
          id: `c${index}`,
          name: `C${index}`,
          field: `c${index}`,
          width,
        })),
        {},
        { rows: 500, height: 500 },
      );

    const states: Array<[string, (slickGrid: SlickGrid<any, Column>) => void]> =
      [
        ['as loaded', () => undefined],
        [
          'pinning added',
          (slickGrid) =>
            slickGrid.setOptions({ pinning: { columns: { left: 2 } } }),
        ],
        [
          'pinning removed',
          (slickGrid) => slickGrid.setOptions({ pinning: null as any }),
        ],
        [
          'pinning re-added',
          (slickGrid) =>
            slickGrid.setOptions({
              pinning: { columns: { left: 1, right: 1 } },
            }),
        ],
        [
          'sticky only',
          (slickGrid) => {
            slickGrid.setOptions({ pinning: null as any });
            const gridColumns = slickGrid.getColumns();
            gridColumns[1].sticky = true;
            slickGrid.setColumns(gridColumns);
          },
        ],
        [
          'configured with the column reset suppressed',
          (slickGrid) => {
            slickGrid.setOptions({ pinning: null as any });
            slickGrid.setOptions(
              { pinning: { columns: { left: 2 } } },
              false,
              true,
            );
          },
        ],
      ];

    /** Applies the docking changes in order up to and including the named one. */
    const applyStatesThrough = (
      slickGrid: SlickGrid<any, Column>,
      label: string,
    ) => {
      for (const [stateLabel, apply] of states) {
        apply(slickGrid);
        if (stateLabel === label) {
          return;
        }
      }
    };

    /** The chrome map is a lookup cache; what matters is that no band entry resolves to an element a scroll would reposition. */
    const dockedChromeCount = (slickGrid: SlickGrid<any, Column>) => {
      const internals = slickGrid as any;
      return [
        ...internals.dockingLayout.left,
        ...internals.dockingLayout.right,
      ].reduce(
        (total: number, entry: any) =>
          total +
          (internals.dockingChromeByColumn?.get(entry.index)?.length || 0),
        0,
      );
    };

    const pages: Array<[string, () => SlickGrid<any, Column>, string[]]> = [
      [
        'example-pinning-columns-and-rows',
        createPinningExampleGrid,
        ['pinning removed'],
      ],
      // The simple example has no pinning until a state adds it.
      [
        'example1-simple',
        createSimpleExampleGrid,
        ['as loaded', 'pinning removed'],
      ],
    ];
    const SUPPRESSED = 'configured with the column reset suppressed';

    describe.each(pages)(
      'on %s',
      (_, createPageGrid, statesWithoutScroller) => {
        // The states are applied in order, as a user would. By the last one the sticky flag from
        // "sticky only" keeps docking applied, so the suppressed column reset also runs on a fresh grid.
        const createInState = (label: string) => {
          const slickGrid = createPageGrid();
          if (label === `${SUPPRESSED} on a fresh grid`) {
            states.find(([stateLabel]) => stateLabel === SUPPRESSED)![1](
              slickGrid,
            );
          } else {
            applyStatesThrough(slickGrid, label);
          }
          return slickGrid;
        };
        const withoutScroller = [
          ...statesWithoutScroller,
          `${SUPPRESSED} on a fresh grid`,
        ];
        const withScroller = states
          .map(([label]) => label)
          .filter((label) => !statesWithoutScroller.includes(label));

        it.each(withoutScroller)(
          'has no proxy scroll owner when %s',
          (label) => {
            const slickGrid = createInState(label);

            expect((slickGrid as any).hasDockingHorizontalScroller()).toBe(
              false,
            );
          },
        );

        it.each(withoutScroller)('renders no docked rows when %s', (label) => {
          createInState(label);

          expect(container.querySelectorAll('.slick-row-docked')).toHaveLength(
            0,
          );
        });

        it.each(withoutScroller)(
          'renders no pinned headers when %s',
          (label) => {
            createInState(label);

            expect(
              container.querySelectorAll(
                '.slick-header-column.slick-column-pinned-left, .slick-header-column.slick-column-pinned-right',
              ),
            ).toHaveLength(0);
          },
        );

        // Only for the states reached in order. The chrome map is a lookup cache: when the example's own
        // pinning is cleared and re-added without the column reset, it still holds the detached header
        // and filter elements of the earlier docking for the same bands.
        it.each(statesWithoutScroller)(
          'resolves no band to chrome that would need repositioning when %s',
          (label) => {
            const slickGrid = createInState(label);

            expect(dockedChromeCount(slickGrid)).toBe(0);
          },
        );

        it.each(withScroller)(
          'has the proxy scroll owner when docking is applied: %s',
          (label) => {
            const slickGrid = createInState(label);

            expect((slickGrid as any).hasDockingHorizontalScroller()).toBe(
              true,
            );
          },
        );
      },
    );

    describe('while the grid is scrolled with pinning configured but not applied', () => {
      const createScrolledGrid = () => {
        const slickGrid = createSimpleExampleGrid();
        slickGrid.setOptions(
          { pinning: { columns: { left: 2 } } },
          false,
          true,
        );
        const viewport =
          container.querySelector<HTMLElement>('.slick-viewport')!;
        stubScrollExtents(viewport, {
          scrollWidth: 900,
          clientWidth: 600,
          scrollHeight: 12500,
          clientHeight: 475,
        });
        scrollElement(viewport, { left: 250 });
        // A vertical scroll renders rows that were never rendered before, which is what would build
        // docked rows if the layout were applied without its scroll owner.
        scrollElement(viewport, { top: 3000 });
        return slickGrid;
      };

      it('reports the pinning as configured', () => {
        const slickGrid = createScrolledGrid();

        expect((slickGrid as any).hasConfiguredDocking()).toBe(true);
      });

      it('creates no proxy scroll owner', () => {
        const slickGrid = createScrolledGrid();

        expect((slickGrid as any).hasDockingHorizontalScroller()).toBe(false);
      });

      it('renders the rows scrolled into view', () => {
        createScrolledGrid();

        expect(
          container.querySelector('.slick-row[data-row="130"]'),
        ).toBeTruthy();
      });

      it('renders none of them as docked', () => {
        createScrolledGrid();

        expect(container.querySelectorAll('.slick-row-docked')).toHaveLength(0);
      });

      it('creates the proxy scroll owner on the column reset that applies the pinning', () => {
        const slickGrid = createScrolledGrid();
        slickGrid.setColumns(slickGrid.getColumns());

        expect((slickGrid as any).hasDockingHorizontalScroller()).toBe(true);
      });

      it('docks the rows once the column reset has applied the pinning', () => {
        const slickGrid = createScrolledGrid();
        slickGrid.setColumns(slickGrid.getColumns());

        expect(
          container.querySelectorAll('.slick-row-docked').length,
        ).toBeGreaterThan(0);
      });
    });

    describe('when a sticky column crosses the edge before setColumns() has run', () => {
      const createStickyGrid = async () => {
        const slickGrid = createSimpleExampleGrid();
        // Wide enough to scroll horizontally, with no docking, so the viewport owns the scroll.
        const gridColumns = slickGrid.getColumns();
        gridColumns.forEach((column) => (column.width = 260));
        slickGrid.setColumns(gridColumns);
        // Marked sticky on the live definitions, without the column reset that applies it.
        slickGrid.getColumns()[1].sticky = true;
        const viewport =
          container.querySelector<HTMLElement>('.slick-viewport')!;
        stubScrollExtents(viewport, { scrollWidth: 1560, clientWidth: 600 });
        scrollElement(viewport, { left: 520 });
        // The sticky layout is resolved on the next animation frame.
        await nextFrame();
        return slickGrid;
      };

      it('creates no proxy scroll owner yet', async () => {
        const slickGrid = await createStickyGrid();

        expect((slickGrid as any).hasDockingHorizontalScroller()).toBe(false);
      });

      it('renders no docked rows', async () => {
        await createStickyGrid();

        expect(container.querySelectorAll('.slick-row-docked')).toHaveLength(0);
      });

      it('resolves no band to chrome that would need repositioning', async () => {
        const slickGrid = await createStickyGrid();

        expect(dockedChromeCount(slickGrid)).toBe(0);
      });

      it('creates the proxy scroll owner on the column reset that applies the flag', async () => {
        const slickGrid = await createStickyGrid();
        slickGrid.setColumns(slickGrid.getColumns());

        expect((slickGrid as any).hasDockingHorizontalScroller()).toBe(true);
      });

      it('docks the rows once the column reset has applied the flag', async () => {
        const slickGrid = await createStickyGrid();
        slickGrid.setColumns(slickGrid.getColumns());

        expect(
          container.querySelectorAll('.slick-row-docked').length,
        ).toBeGreaterThan(0);
      });
    });
  });

  // A right-to-left grid keeps the browser's native, negative scrollLeft. The visible column range
  // must be measured from the leading edge by the distance scrolled; otherwise a canvas wider than
  // about three viewports renders its far end and leaves the columns in view blank.
  describe.each([
    ['without pinning', {}],
    ['with a pinned column', { pinning: { columns: { left: 1 } } }],
  ])('a wide right-to-left grid %s', (_, options: GridOption) => {
    const COLS = 30;
    const VIEWPORT_WIDTH = 600;
    const ROW = 1;
    const maxScroll = COLS * 100 - VIEWPORT_WIDTH;

    const createWideGrid = () =>
      createGrid(
        VIEWPORT_WIDTH,
        makeColumns(COLS, 100),
        { rtl: true, ...options },
        { rows: 200 },
      );

    /** The element that owns the horizontal scroll: the docking scrollbar when there is one. */
    const scrollOwner = () =>
      container.querySelector<HTMLElement>(
        '.slick-docking-horizontal-scroller',
      ) || container.querySelector<HTMLElement>('.slick-viewport')!;

    /** Scrolls a fraction of the way across; a right-to-left browser reports the position as a negative offset. */
    const scrollAcross = async (fraction: number) => {
      const owner = scrollOwner();
      stubScrollExtents(owner, {
        scrollWidth: COLS * 100,
        clientWidth: VIEWPORT_WIDTH,
      });
      scrollElement(owner, { left: -Math.round(maxScroll * fraction) });
      await nextFrame();
    };

    /** Columns whose span along the inline axis overlaps the viewport once it has scrolled `distance` px. */
    const columnsInView = (
      slickGrid: SlickGrid<any, Column>,
      distance: number,
    ) => {
      const pinnedCount = slickGrid.getPinnedColumns('left').length;
      const inView = Array.from({ length: pinnedCount }, (_, index) => index);
      for (let index = pinnedCount; index < COLS; index++) {
        const start = index * 100 - distance;
        if (start + 100 > pinnedCount * 100 && start < VIEWPORT_WIDTH) {
          inView.push(index);
        }
      }
      return inView;
    };

    const blankColumns = (
      slickGrid: SlickGrid<any, Column>,
      distance: number,
    ) =>
      columnsInView(slickGrid, distance).filter(
        (index) => !slickGrid.getCellNode(ROW, index),
      );

    it('has a canvas more than three viewports wide', () => {
      const slickGrid = createWideGrid();

      expect(slickGrid.getCanvasWidth()).toBeGreaterThan(3 * VIEWPORT_WIDTH);
    });

    it('renders a cell for every column in view at the start of the scroll', () => {
      const slickGrid = createWideGrid();

      expect(blankColumns(slickGrid, 0)).toEqual([]);
    });

    it.each([
      ['middle', 0.5],
      ['end', 1],
    ])(
      'keeps the negative scrollLeft when scrolled to the %s',
      async (_, fraction) => {
        const slickGrid = createWideGrid();
        await scrollAcross(fraction);

        expect((slickGrid as any).scrollLeft).toBe(
          -Math.round(maxScroll * fraction),
        );
      },
    );

    it.each([
      ['middle', 0.5],
      ['end', 1],
    ])(
      'renders a cell for every column in view at the %s of the scroll',
      async (_, fraction) => {
        const slickGrid = createWideGrid();
        await scrollAcross(fraction);

        expect(
          blankColumns(slickGrid, Math.round(maxScroll * fraction)),
        ).toEqual([]);
      },
    );
  });
});
