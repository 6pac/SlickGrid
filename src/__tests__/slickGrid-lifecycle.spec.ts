import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Column, GridOption } from '../models';
import { SlickGrid } from '../slick.grid';
import { ColAutosizeMode, GridAutosizeColsMode, RowSelectionMode, ValueFilterMode } from '../slick.core';

const columns: Column[] = [
  { id: 'a', field: 'a', name: 'A', width: 120 },
  { id: 'b', field: 'b', name: 'B', width: 120 },
  { id: 'c', field: 'c', name: 'C', width: 120 },
];
const makeData = (count = 20) => Array.from({ length: count }, (_, i) => ({ id: i, a: `a${i}`, b: `b${i}`, c: `c${i}` }));

/** jsdom has no layout: give the hidden autosize probes (header clone and measuring cell) a width that grows with their text. */
const stubTextWidth = () => {
  const offsetWidth = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'offsetWidth')!;
  vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockImplementation(function (this: HTMLElement) {
    return this.style.visibility === 'hidden' ? (this.textContent?.length ?? 0) * 8 + 8 : offsetWidth.get!.call(this);
  });
};

describe('SlickGrid lifecycle and API contracts', () => {
  let grid: SlickGrid<any, Column> | undefined;
  let container: HTMLDivElement;

  afterEach(() => {
    grid?.destroy(true);
    grid = undefined;
    document.body.textContent = '';
    vi.restoreAllMocks();
  });

  const createContainer = () => {
    const elm = document.createElement('div');
    elm.style.width = '800px';
    elm.style.height = '400px';
    document.body.appendChild(elm);
    Object.defineProperty(elm, 'clientWidth', { configurable: true, value: 800 });
    Object.defineProperty(elm, 'clientHeight', { configurable: true, value: 400 });
    return elm;
  };

  const createGrid = (options: GridOption = {}, gridColumns: Column[] = columns, gridData: any = makeData()): SlickGrid<any, Column> => {
    container = createContainer();
    grid = new SlickGrid(container, gridData, gridColumns.map((column) => ({ ...column })) as Column[], {
      enableCellNavigation: true,
      enableColumnReorder: false,
      errorCallback: vi.fn(),
      ...options,
    });
    return grid;
  };

  const colById = (id: string) => grid!.getColumns().find((column) => column.id === id)!;

  describe('destroy(true)', () => {
    const footerOptions: GridOption = { showHeaderRow: true, createFooterRow: true, showFooterRow: true };
    const pinningOptions: GridOption = { ...footerOptions, pinning: { columns: { left: 0 }, rows: { top: [0] } } };
    const elementFields = [
      '_container',
      '_headerL',
      '_headerRoot',
      '_contentRoot',
      '_viewportNode',
      '_canvasNode',
      '_focusSink',
      '_style',
      '_headers',
      '_viewport',
      '_canvas',
      '_headerRowScroller',
      '_footerRowScroller',
    ];
    const pinnedOnlyFields = ['_dockingOverlay', '_dockingHorizontalScroller', 'dockingHeaderRegions'];
    const gridTypes = [
      { name: 'plain', options: footerOptions },
      { name: 'pinned', options: pinningOptions },
    ];

    /** Destroys the grid and hands back its instance, so the shared afterEach does not destroy it a second time. */
    const destroyGrid = (options: GridOption) => {
      const internals = createGrid(options) as any;
      grid!.destroy(true);
      grid = undefined;
      return internals;
    };

    describe.each(gridTypes)('on a $name grid', ({ options }) => {
      it.each(elementFields)('should hold "%s" before destroy', (field) => {
        const internals = createGrid(options) as any;
        expect(internals[field]).not.toBeNull();
        expect(internals[field]).toBeDefined();
      });

      it.each(elementFields)('should null "%s" after destroy(true)', (field) => {
        expect(destroyGrid(options)[field]).toBeNull();
      });

      it('should empty the container', () => {
        destroyGrid(options);
        expect(container.children.length).toBe(0);
      });
    });

    describe('on a pinned grid', () => {
      it.each(pinnedOnlyFields)('should hold the docking field "%s" before destroy', (field) => {
        const internals = createGrid(pinningOptions) as any;
        expect(internals[field]).not.toBeNull();
        expect(internals[field]).toBeDefined();
      });

      it.each(pinnedOnlyFields)('should null the docking field "%s" after destroy(true)', (field) => {
        expect(destroyGrid(pinningOptions)[field]).toBeNull();
      });

      it('should clear dockingChromeByColumn', () => {
        expect(destroyGrid(pinningOptions).dockingChromeByColumn.size).toBe(0);
      });
    });
  });

  describe('footer row lifecycle', () => {
    it('should construct when "showFooterRow" is enabled without "createFooterRow"', () => {
      expect(() => createGrid({ showFooterRow: true })).not.toThrow();
    });

    it('should return undefined from getFooterRow() when the grid has no footer row', () => {
      createGrid();
      expect(grid!.getFooterRow()).toBeUndefined();
    });

    it('should fire onFooterRowCellRendered once per column on setColumns()', () => {
      createGrid({ createFooterRow: true, showFooterRow: true });
      const renderedSpy = vi.fn();
      grid!.onFooterRowCellRendered.subscribe(renderedSpy);

      grid!.setColumns(grid!.getColumns());

      expect(renderedSpy).toHaveBeenCalledTimes(columns.length);
    });
  });

  // complements slickGrid.spec "should lazily create footer row when "createFooterRow" is enabled at runtime",
  // which starts with `showFooterRow: true`; these start from a grid without any footer option
  describe('createFooterRow enabled at runtime on a grid without footer options', () => {
    it('should not throw', () => {
      createGrid();
      expect(() => grid!.setOptions({ createFooterRow: true, showFooterRow: true })).not.toThrow();
    });

    it('should build one footer scroller', () => {
      createGrid();
      grid!.setOptions({ createFooterRow: true, showFooterRow: true });
      expect(container.querySelectorAll('.slick-footerrow').length).toBe(1);
    });

    it('should render one footer cell per column', () => {
      createGrid();
      grid!.setOptions({ createFooterRow: true, showFooterRow: true });
      expect(container.querySelectorAll('.slick-footerrow-column').length).toBe(columns.length);
    });

    it('should fire onFooterRowCellRendered once per column', () => {
      createGrid();
      const renderedSpy = vi.fn();
      grid!.onFooterRowCellRendered.subscribe(renderedSpy);

      grid!.setOptions({ createFooterRow: true, showFooterRow: true });

      expect(renderedSpy).toHaveBeenCalledTimes(columns.length);
    });
  });

  describe('grid API contracts', () => {
    let target: HTMLDivElement;

    beforeEach(() => {
      createGrid({ showHeaderRow: false });
      target = document.createElement('div');
      document.body.appendChild(target);
    });

    describe('applyHtmlCode()', () => {
      it('should keep existing children when "emptyTarget" is false', () => {
        target.innerHTML = '<span>old</span>';
        const extra = document.createElement('b');
        extra.textContent = 'new';

        grid!.applyHtmlCode(target, extra, { emptyTarget: false });

        expect(target.innerHTML).toBe('<span>old</span><b>new</b>');
      });

      it('should empty the target before appending an element by default', () => {
        target.innerHTML = '<span>old</span>';
        const extra = document.createElement('i');
        extra.textContent = 'only';

        grid!.applyHtmlCode(target, extra);

        expect(target.innerHTML).toBe('<i>only</i>');
      });

      it('should skip an empty reassignment on an empty target by default', () => {
        const textContentSpy = vi.spyOn(target, 'textContent', 'set');
        grid!.applyHtmlCode(target, undefined);
        expect(textContentSpy).not.toHaveBeenCalled();
      });

      it('should render an html string', () => {
        grid!.applyHtmlCode(target, '<em>html</em>');
        expect(target.querySelector('em')?.textContent).toBe('html');
      });

      it('should write a number as text', () => {
        grid!.applyHtmlCode(target, 42 as any);
        expect(target.textContent).toBe('42');
      });
    });

    it('should expose triggerEvent() publicly', () => {
      expect(typeof grid!.triggerEvent).toBe('function');
    });

    it('should expose validateAndEnforceOptions() publicly', () => {
      expect(typeof grid!.validateAndEnforceOptions).toBe('function');
    });

    describe('setHeaderRowVisibility() with animate false', () => {
      // with jQuery on the page the animated path hands over to an async slide, so this stub never shows or hides anything
      beforeEach(() => {
        (window as any).jQuery = vi.fn(() => ({ slideDown: vi.fn(), slideUp: vi.fn() }));
      });

      afterEach(() => {
        delete (window as any).jQuery;
      });

      it('should show the header row synchronously', () => {
        grid!.setHeaderRowVisibility(true, false);
        expect(container.querySelector<HTMLDivElement>('.slick-headerrow')!.style.display).not.toBe('none');
      });

      it('should hide the header row synchronously', () => {
        grid!.setHeaderRowVisibility(true, false);
        grid!.setHeaderRowVisibility(false, false);
        expect(container.querySelector<HTMLDivElement>('.slick-headerrow')!.style.display).toBe('none');
      });

      it('should not hand over to the jQuery slide animation', () => {
        grid!.setHeaderRowVisibility(true, false);
        expect((window as any).jQuery).not.toHaveBeenCalled();
      });

      it('should update the "showHeaderRow" option', () => {
        grid!.setHeaderRowVisibility(true, false);
        expect(grid!.getOptions().showHeaderRow).toBe(true);
      });
    });

    describe('setColumns() rejecting a pinning that leaves no center column', () => {
      const allPinned = () => columns.map((column) => ({ ...column, pinned: 'left' as const }));

      it('should return false', () => {
        expect(grid!.setColumns(allPinned())).toBe(false);
      });

      it('should not fire onBeforeSetColumns', () => {
        const beforeSetColumnsSpy = vi.fn();
        grid!.onBeforeSetColumns.subscribe(beforeSetColumnsSpy);

        grid!.setColumns(allPinned());

        expect(beforeSetColumnsSpy).not.toHaveBeenCalled();
      });

      it('should leave the input columns untouched', () => {
        const input = allPinned();
        grid!.setColumns(input);
        expect(input).toEqual(allPinned());
      });

      it('should keep the current columns', () => {
        grid!.setColumns(allPinned());
        expect(grid!.getColumns().map((column) => column.id)).toEqual(['a', 'b', 'c']);
      });

      it('should call the "errorCallback" grid option', () => {
        grid!.setColumns(allPinned());
        expect(grid!.getOptions().errorCallback).toHaveBeenCalled();
      });
    });

    describe('setColumns() with a valid column set', () => {
      it('should return true', () => {
        expect(grid!.setColumns(columns.map((column) => ({ ...column })))).toBe(true);
      });

      it('should fire onBeforeSetColumns once', () => {
        const beforeSetColumnsSpy = vi.fn();
        grid!.onBeforeSetColumns.subscribe(beforeSetColumnsSpy);

        grid!.setColumns(columns.map((column) => ({ ...column })));

        expect(beforeSetColumnsSpy).toHaveBeenCalledTimes(1);
      });
    });

    it('should provide the column and the keyboard event to onHeaderKeyDown', () => {
      const keyDownSpy = vi.fn();
      grid!.onHeaderKeyDown.subscribe(keyDownSpy);
      const headerColumn = container.querySelector<HTMLDivElement>('.slick-header-column[data-id="b"]')!;

      headerColumn.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));

      expect(keyDownSpy).toHaveBeenCalledWith(
        expect.anything(),
        expect.objectContaining({ column: expect.objectContaining({ id: 'b' }), event: expect.objectContaining({ type: 'keydown' }) })
      );
    });
  });

  // complements slickGrid.spec "should not render hidden column cells in group totals rows...", which keys the metadata
  // by column index; these key it by column id and also check a non-group row
  describe('hidden columns in group rows with metadata keyed by column id', () => {
    const groupColumns: Column[] = [
      { id: 'id', field: 'id', name: '#', width: 50 },
      { id: 'firstName', field: 'firstName', name: 'First Name', hidden: true },
      { id: 'lastName', field: 'lastName', name: 'Last Name', hidden: true },
      { id: 'age', field: 'age', name: 'Age', width: 100 },
    ];
    const items = [
      { id: 0, firstName: 'Group', lastName: '', age: 0 },
      { id: 1, firstName: 'Totals', lastName: '', age: 58 },
      { id: 2, firstName: 'Hidden', lastName: 'Name', age: 58 },
    ];
    const metadata = [
      { cssClasses: 'slick-group', isGroup: true, columns: { firstName: { colspan: '*', formatter: () => 'Group A' } } },
      { cssClasses: 'slick-group-totals', isGroup: true },
      { columns: { firstName: { formatter: () => 'Still hidden' } } },
    ];
    const customDataView = { getItemMetadata: (row: number) => metadata[row], getLength: () => items.length, getItem: (row: number) => items[row] };
    const renderPaths = [
      { name: 'initial render', rerender: false },
      { name: 'cell cleanup and render', rerender: true },
    ];

    const createGroupGrid = (rerender: boolean) => {
      createGrid({}, groupColumns, customDataView);
      if (rerender) {
        // evict the rendered cells so the cleanup path has to recreate the title and the totals
        const range = grid!.getRenderedRange();
        (grid as any).cleanUpAndRenderCells({ ...range, leftPx: 10000, rightPx: 11000 });
        (grid as any).cleanUpAndRenderCells(range);
      }
      return (row: number) => container.querySelector(`[data-row="${row}"]`)!;
    };

    describe.each(renderPaths)('during $name', ({ rerender }) => {
      it('should render the group title in the hidden column cell spanning to the last column', () => {
        const rowNode = createGroupGrid(rerender);
        expect(rowNode(0).querySelector('.l1.r3')?.textContent).toBe('Group A');
      });

      it('should not render the hidden column of the totals row', () => {
        const rowNode = createGroupGrid(rerender);
        expect(rowNode(1).querySelector('.l1')).toBeNull();
      });

      it('should render only the two visible cells of the totals row', () => {
        const rowNode = createGroupGrid(rerender);
        expect(rowNode(1).querySelectorAll('.slick-cell').length).toBe(2);
      });

      it('should render only the two visible cells of a non-group row with column metadata', () => {
        const rowNode = createGroupGrid(rerender);
        expect(rowNode(2).querySelectorAll('.slick-cell').length).toBe(2);
      });
    });
  });

  describe('autosize', () => {
    describe('autoSize.colValueArray', () => {
      // header names are deliberately short: contentSizePx is max(headerWidthPx, measured), so a wide header would mask a failed measurement
      const autosizeTypedColumns = () => {
        createGrid(
          { autosizeColsMode: GridAutosizeColsMode.IgnoreViewport },
          [
            { id: 'text', name: 'T', field: 'text', width: 80 },
            { id: 'when', name: 'W', field: 'when', width: 80 },
            { id: 'flag', name: 'F', field: 'flag', width: 80 },
          ],
          Array.from({ length: 20 }, (_, i) => ({ id: i, text: `Task ${i}`, when: new Date(2009, 8, 30, 12, 20, 20), flag: i % 2 === 0 }))
        );
        const cols = grid!.getColumns();
        cols.forEach((column) => {
          column.width = 80;
          column.autoSize = { autosizeMode: ColAutosizeMode.ContentIntelligent };
        });
        grid!.setColumns(cols);
        stubTextWidth();
        grid!.autosizeColumns();
        return (id: string) => colById(id).autoSize!;
      };

      it('should route a date column through colValueArray', () => {
        expect(autosizeTypedColumns()('when').colValueArray).toBeTruthy();
      });

      it('should route a boolean column through colValueArray', () => {
        expect(autosizeTypedColumns()('flag').colValueArray).toBeTruthy();
      });

      it('should not route a string column through colValueArray', () => {
        expect(autosizeTypedColumns()('text').colValueArray).toBeFalsy();
      });

      it('should measure the date values beyond the header width', () => {
        const autoSize = autosizeTypedColumns()('when');
        expect(autoSize.contentSizePx).toBeGreaterThan(autoSize.headerWidthPx!);
      });

      it('should measure the boolean values beyond the header width', () => {
        const autoSize = autosizeTypedColumns()('flag');
        expect(autoSize.contentSizePx).toBeGreaterThan(autoSize.headerWidthPx!);
      });

      it('should still measure a string column beyond the header width', () => {
        const autoSize = autosizeTypedColumns()('text');
        expect(autoSize.contentSizePx).toBeGreaterThan(autoSize.headerWidthPx!);
      });
    });

    describe('measurement', () => {
      const LONG_ROW = 7;
      const measurementData = Array.from({ length: 20 }, (_, i) => ({
        id: i,
        wide: i === LONG_ROW ? 'a considerably longer value that needs a wide column' : 'short',
        dup: i === LONG_ROW ? 'the one long value hidden among many duplicates' : 'dup',
        code: i === LONG_ROW ? 'ABCDEFGH' : 'AB',
        suffix: i === LONG_ROW ? 'with a long suffix read from the same row' : '',
        amount: i === 0 ? '' : String(i * 1111),
      }));
      const measurementColumns = (): Column[] => [
        { id: 'wide', name: 'W', field: 'wide', width: 40 },
        {
          id: 'dup',
          name: 'D',
          field: 'dup',
          width: 40,
          autoSize: { autosizeMode: ColAutosizeMode.Content, rowSelectionMode: RowSelectionMode.AllRows, valueFilterMode: ValueFilterMode.DeDuplicate },
        },
        { id: 'code', name: 'C', field: 'code', width: 40, formatter: (_row, _cell, value, _col, dataContext) => `${value} ${dataContext.suffix}` },
        { id: 'amount', name: 'A', field: 'amount', width: 40, autoSize: { colDataTypeOf: 'number' } },
      ];
      const createMeasurementGrid = () => createGrid({ autosizeColsMode: GridAutosizeColsMode.IgnoreViewport }, measurementColumns(), measurementData);

      const autosizeAllColumns = () => {
        createMeasurementGrid();
        stubTextWidth();
        grid!.autosizeColumns();
        return (id: string) => colById(id).autoSize!;
      };

      describe('autosizeColumn()', () => {
        const autosizeWideColumn = () => {
          createMeasurementGrid();
          stubTextWidth();
          grid!.autosizeColumn('wide');
          return colById('wide');
        };

        it('should compute a content width wider than the header', () => {
          // "W" alone measures 16px with the stub
          expect(autosizeWideColumn().autoSize!.widthPx).toBeGreaterThan(200);
        });

        it('should apply the computed width to the column', () => {
          const column = autosizeWideColumn();
          expect(column.width).toBe(column.autoSize!.widthPx);
        });

        it('should re-render the header at the computed width', () => {
          const column = autosizeWideColumn();
          expect(parseFloat(container.querySelector<HTMLDivElement>('.slick-header-column[data-id="wide"]')!.style.width)).toBeCloseTo(column.width!);
        });
      });

      it('should measure the unique values with the DeDuplicate value filter', () => {
        expect(autosizeAllColumns()('dup').contentSizePx).toBeGreaterThan(200);
      });

      it('should reduce a ContentIntelligent string column to its longest value', () => {
        expect(autosizeAllColumns()('code').valueFilterMode).toBe(ValueFilterMode.GetLongestText);
      });

      it('should give the formatter the source row of the value being measured', () => {
        // measured against row 0 (empty suffix) the content is only "ABCDEFGH "
        expect(autosizeAllColumns()('code').contentSizePx).toBeGreaterThan(200);
      });

      it('should use autoSize.colDataTypeOf instead of guessing the type from row 0', () => {
        // row 0 holds an empty string, so guessing from row 0 picks the string strategy (GetLongestText)
        expect(autosizeAllColumns()('amount').valueFilterMode).toBe(ValueFilterMode.GetGreatestAndSub);
      });
    });

    describe('row sampling of ContentIntelligent columns', () => {
      // the only long values sit at row 300, beyond the default sample of the first 200 rows
      const autosizeLargeDataset = (readAllRows: boolean) => {
        const autoSize = readAllRows ? { rowSelectionMode: RowSelectionMode.AllRows } : undefined;
        createGrid(
          { autosizeColsMode: GridAutosizeColsMode.IgnoreViewport },
          [
            { id: 'late', name: 'L', field: 'late', width: 40, autoSize: autoSize && { ...autoSize } },
            { id: 'size', name: 'S', field: 'size', width: 40, autoSize: autoSize && { ...autoSize } },
          ],
          Array.from({ length: 500 }, (_, j) => ({
            id: j,
            late: j === 300 ? 'a long value that only appears far down the dataset' : 'short',
            size: j === 300 ? 123456789 : j,
          }))
        );
        stubTextWidth();
        grid!.autosizeColumns();
        return (id: string) => colById(id).autoSize!;
      };

      describe('by default', () => {
        it('should keep the FirstNRows mode of a string column', () => {
          expect(autosizeLargeDataset(false)('late').rowSelectionMode).toBe(RowSelectionMode.FirstNRows);
        });

        it('should keep the FirstNRows mode of a number column', () => {
          expect(autosizeLargeDataset(false)('size').rowSelectionMode).toBe(RowSelectionMode.FirstNRows);
        });

        it('should sample 200 rows', () => {
          expect(autosizeLargeDataset(false)('late').rowSelectionCount).toBe(200);
        });

        it('should not measure a long string beyond row 200', () => {
          expect(autosizeLargeDataset(false)('late').contentSizePx).toBeLessThan(100);
        });

        it('should not measure a large number beyond row 200', () => {
          expect(autosizeLargeDataset(false)('size').contentSizePx).toBeLessThan(60);
        });
      });

      describe('with rowSelectionMode AllRows', () => {
        it('should keep the AllRows mode of a string column', () => {
          expect(autosizeLargeDataset(true)('late').rowSelectionMode).toBe(RowSelectionMode.AllRows);
        });

        it('should keep the AllRows mode of a number column', () => {
          expect(autosizeLargeDataset(true)('size').rowSelectionMode).toBe(RowSelectionMode.AllRows);
        });

        it('should measure the long string at row 300', () => {
          expect(autosizeLargeDataset(true)('late').contentSizePx).toBeGreaterThan(200);
        });

        it('should measure the nine-digit number at row 300', () => {
          expect(autosizeLargeDataset(true)('size').contentSizePx).toBeGreaterThan(60);
        });
      });
    });
  });
});
