import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { Column, GridOption } from '../models/index.js';
import { ColAutosizeMode, GridAutosizeColsMode } from '../slick.core.js';
import { SlickGrid } from '../slick.grid.js';

const { FitColsToViewport, IgnoreViewport, LegacyForceFit, LegacyOff, None } = GridAutosizeColsMode;

describe('autosizing columns automatically', () => {
  let container: HTMLDivElement;
  let grid: SlickGrid;
  let columns: Column[];

  const setSize = (width: number, height = 400) => {
    Object.defineProperty(container, 'clientWidth', { configurable: true, value: width });
    Object.defineProperty(container, 'clientHeight', { configurable: true, value: height });
    container.style.height = `${height}px`;
    // jsdom has no layout, a size of 0 is what the grid takes for a hidden element
    Object.defineProperty(container, 'offsetWidth', { configurable: true, value: width });
  };
  const createGrid = (options: Partial<GridOption>, rowCount = 3) => {
    const data = Array.from({ length: rowCount }, (_, id) => ({ id, a: `a${id}`, b: `b${id}` }));
    // the Guide mode scales the current widths, so the result doesn't depend on measuring text
    columns = ['a', 'b'].map((id) => ({ id, field: id, name: id, width: 150, autoSize: { autosizeMode: ColAutosizeMode.Guide } })) as Column[];
    grid = new SlickGrid<any, Column>(container, data, columns, { rowHeight: 25, ...options } as GridOption);
  };
  const widths = () => grid.getColumns().map((column) => Math.round(column.width!));
  const total = () => widths().reduce((sum, width) => sum + width, 0);

  beforeEach(() => {
    container = document.createElement('div');
    document.body.appendChild(container);
    setSize(600);
  });

  afterEach(() => {
    grid?.destroy(true);
    document.body.textContent = '';
  });

  describe('autosizeColsOnInit', () => {
    it('should keep the column widths by default', () => {
      createGrid({ autosizeColsMode: FitColsToViewport });

      expect(widths()).toEqual([150, 150]);
    });

    it('should fit the columns when the grid is initialized', () => {
      createGrid({ autosizeColsMode: FitColsToViewport, autosizeColsOnInit: true });

      expect(total()).toBeGreaterThan(590);
      expect(total()).toBeLessThanOrEqual(600);
    });

    it.each([None, LegacyOff])('should do nothing in the "%s" mode', (autosizeColsMode) => {
      createGrid({ autosizeColsMode, autosizeColsOnInit: true });

      expect(widths()).toEqual([150, 150]);
    });
  });

  describe('autosizeColsOnResize', () => {
    it('should not fit the columns again by default', () => {
      createGrid({ autosizeColsMode: FitColsToViewport });
      setSize(900);
      grid.resizeCanvas();

      expect(widths()).toEqual([150, 150]);
    });

    it('should not size the columns when the grid is initialized', () => {
      createGrid({ autosizeColsMode: FitColsToViewport, autosizeColsOnResize: true });

      expect(widths()).toEqual([150, 150]);
    });

    it('should fit the columns again when the width changes', () => {
      createGrid({ autosizeColsMode: FitColsToViewport, autosizeColsOnResize: true });
      setSize(900);
      grid.resizeCanvas();

      expect(total()).toBeGreaterThan(890);

      setSize(500);
      grid.resizeCanvas();

      expect(total()).toBeGreaterThan(490);
      expect(total()).toBeLessThanOrEqual(500);
    });

    it('should keep the widths that the user chose when only the height changes', () => {
      createGrid({ autosizeColsMode: FitColsToViewport, autosizeColsOnInit: true, autosizeColsOnResize: true });
      columns[0].width = 100;
      setSize(600, 300);
      grid.resizeCanvas();

      expect(widths()[0]).toBe(100);
    });

    it('should wait until a hidden grid is shown', () => {
      createGrid({ autosizeColsMode: FitColsToViewport, autosizeColsOnInit: true, autosizeColsOnResize: true });
      const before = widths();
      setSize(0);
      grid.resizeCanvas();

      expect(widths()).toEqual(before);

      setSize(900);
      grid.resizeCanvas();

      expect(total()).toBeGreaterThan(890);
    });

    it('should fit the columns again when a vertical scrollbar appears', () => {
      createGrid({ autosizeColsMode: FitColsToViewport, autosizeColsOnInit: true, autosizeColsOnResize: true });
      (grid as any).scrollbarDimensions = { width: 20, height: 20 };
      container.querySelector('.slick-viewport')!.getBoundingClientRect = () => ({ width: 600, height: 400 }) as DOMRect;
      grid.updateRowCount(); // 3 rows fit in 400px
      const before = total();
      expect(before).toBeGreaterThan(590);

      grid.setData(Array.from({ length: 100 }, (_, id) => ({ id, a: `a${id}`, b: `b${id}` })), true);

      expect(total()).toBeLessThanOrEqual(580);
      expect(total()).toBeLessThan(before);
    });

    it.each([None, LegacyOff, IgnoreViewport])('should do nothing in the "%s" mode', (autosizeColsMode) => {
      createGrid({ autosizeColsMode, autosizeColsOnResize: true });
      setSize(900);
      grid.resizeCanvas();

      expect(widths()).toEqual([150, 150]);
    });
  });

  it('should leave the legacy force-fit as it is', () => {
    createGrid({ autosizeColsMode: LegacyForceFit, forceFitColumns: true });
    setSize(900);
    grid.resizeCanvas();

    expect(total()).toBe(900);
  });
});
