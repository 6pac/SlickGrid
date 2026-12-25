import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Column, GridOption } from '../models/index.js';
import { SlickGrid } from '../slick.grid.js';

describe('viewport height and position', () => {
  let container: HTMLDivElement;

  beforeEach(() => {
    const style = document.createElement('style');
    style.textContent = '.slick-header-root, .slick-content-root { position: absolute; }';
    container = document.createElement('div');
    document.body.append(style, container);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    document.body.textContent = '';
  });

  const createGrid = (cssText: string, options: GridOption = {}) => {
    container.style.cssText = cssText;
    return new SlickGrid<any, Column>(container, [{ a: 1 }], [{ id: 'a', field: 'a', name: 'a' }], options as any);
  };
  const setRenderedHeights = (heights: Record<string, number>) => {
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
      const match = Object.keys(heights).find((selector) => this.matches(selector));
      return { height: match ? heights[match] : 0, width: 0, top: 0, left: 0, right: 0, bottom: 0, x: 0, y: 0 } as DOMRect;
    });
  };

  describe('container border', () => {
    const boxCss = 'height: 200px; border: 2px solid black; padding: 5px 0 3px';

    it('should subtract the border of a content-box container from its rendered height', () => {
      container.id = 'grid';
      setRenderedHeights({ '#grid': 212 });
      const grid = createGrid(`box-sizing: content-box; ${boxCss}`, { showColumnHeader: false });

      expect(grid.getViewportHeight()).toBe(200);
    });

    it('should use the CSS height of a content-box container that is not rendered', () => {
      const grid = createGrid(`box-sizing: content-box; ${boxCss}`, { showColumnHeader: false });

      expect(grid.getViewportHeight()).toBe(200);
    });

    it('should subtract the border and padding of a border-box container', () => {
      const grid = createGrid(`box-sizing: border-box; ${boxCss}`, { showColumnHeader: false });

      expect(grid.getViewportHeight()).toBe(188);
    });
  });

  describe('autoHeight container', () => {
    const boxCss = 'border: 2px solid black; padding: 5px 0 3px';
    const options: GridOption = { autoHeight: true, rowHeight: 25, showColumnHeader: false };

    it('should leave the border and padding out of the height of a content-box container', () => {
      createGrid(`box-sizing: content-box; ${boxCss}`, options);

      expect(container.style.height).toBe('25px');
    });

    it('should include the border and padding in the height of a border-box container', () => {
      createGrid(`box-sizing: border-box; ${boxCss}`, options);

      expect(container.style.height).toBe('37px');
    });
  });

  it('should not offset the rows by the header row when the column header is hidden', () => {
    createGrid('height: 200px', { showColumnHeader: false, showHeaderRow: true, headerRowHeight: 28 });

    expect(container.querySelector<HTMLDivElement>('.slick-content-root')!.style.top).toBe('0px');
  });

  describe('top header panel', () => {
    const topHeader: GridOption = { createTopHeaderPanel: true, showTopHeaderPanel: true, topHeaderPanelHeight: 30 };
    const rowsTop = () => container.querySelector<HTMLDivElement>('.slick-content-root')!.style.top;

    beforeEach(() => setRenderedHeights({ '.slick-header-root': 25 }));

    it('should not offset the rows by the panel with autoHeight', () => {
      createGrid('', { ...topHeader, autoHeight: true });

      expect(rowsTop()).toBe('25px');
    });

    it('should offset the rows by the panel without autoHeight', () => {
      createGrid('height: 200px', topHeader);

      expect(rowsTop()).toBe('55px');
    });

    it('should offset the rows by the panel when the column header is hidden', () => {
      setRenderedHeights({});
      createGrid('height: 200px', { ...topHeader, showColumnHeader: false });

      expect(rowsTop()).toBe('30px');
    });
  });
});
