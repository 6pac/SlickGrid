import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { Column, GridOption } from '../models/index.js';
import { SlickGrid } from '../slick.grid.js';

const SCROLLBAR_WIDTH = 17;

class TestGrid extends SlickGrid<any, Column> {
  // jsdom has no layout, so it has no scrollbar to measure
  protected override measureScrollbar() {
    return { width: SCROLLBAR_WIDTH, height: SCROLLBAR_WIDTH };
  }
}

describe('sizing the grid to its columns', () => {
  let container: HTMLDivElement;
  let grid: TestGrid;

  const createGrid = (options: Partial<GridOption> = {}) => {
    const columns: Column[] = [
      { id: 'a', field: 'a', name: 'a', width: 150 },
      { id: 'b', field: 'b', name: 'b', width: 100, hidden: true },
      { id: 'c', field: 'c', name: 'c' },
    ];
    grid = new TestGrid(container, [{ id: 1 }], columns, { defaultColumnWidth: 70, ...options } as GridOption);
  };

  beforeEach(() => {
    container = document.createElement('div');
    container.style.width = '600px';
    document.body.appendChild(container);
  });

  afterEach(() => {
    grid?.destroy(true);
    document.body.textContent = '';
  });

  describe('getColumnTotalWidth()', () => {
    it('should add up the widths of the visible columns', () => {
      createGrid();

      expect(grid.getColumnTotalWidth()).toBe(220);
    });

    it('should include the scrollbar when asked to', () => {
      createGrid();

      expect(grid.getColumnTotalWidth(true)).toBe(220 + SCROLLBAR_WIDTH);
    });
  });

  describe('autoSizeGridToColumns', () => {
    it('should keep the width of the container by default', () => {
      createGrid();

      expect(container.style.width).toBe('600px');
    });

    it('should set the width of the container to the columns and the scrollbar', () => {
      createGrid({ autoSizeGridToColumns: true });

      expect(container.style.width).toBe(`${220 + SCROLLBAR_WIDTH}px`);
      expect(grid.getColumns().map((column) => column.width)).toEqual([150, 100, 70]);
    });

    it('should not leave room for a scrollbar with autoHeight', () => {
      createGrid({ autoSizeGridToColumns: true, autoHeight: true });

      expect(container.style.width).toBe('220px');
    });

    it('should add the padding and the border of a border-box container', () => {
      container.style.cssText = 'width: 600px; box-sizing: border-box; padding: 0 5px; border: 1px solid black';
      createGrid({ autoSizeGridToColumns: true });

      expect(container.style.width).toBe(`${220 + SCROLLBAR_WIDTH + 12}px`);
    });

    it('should use the columns that are set before an explicit initialization', () => {
      createGrid({ autoSizeGridToColumns: true, explicitInitialization: true });
      expect(container.style.width).toBe('600px');

      grid.setColumns([{ id: 'a', field: 'a', name: 'a', width: 90 }]);
      grid.init();

      expect(container.style.width).toBe(`${90 + SCROLLBAR_WIDTH}px`);
    });
  });
});
