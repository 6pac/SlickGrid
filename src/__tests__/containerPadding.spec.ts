import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { Column } from '../models/index.js';
import { Utils } from '../slick.core.js';
import { SlickGrid } from '../slick.grid.js';

describe('container padding', () => {
  let container: HTMLDivElement;

  const setClientSize = (width: number, height: number) => {
    Object.defineProperty(container, 'clientWidth', { configurable: true, value: width });
    Object.defineProperty(container, 'clientHeight', { configurable: true, value: height });
  };

  beforeEach(() => {
    container = document.createElement('div');
    container.style.padding = '1px 20px 3px 10px';
    document.body.appendChild(container);
    setClientSize(530, 204);
  });

  afterEach(() => {
    document.body.textContent = '';
  });

  it('should read a computed style with Utils.getElementProp()', () => {
    expect(Utils.getElementProp(container, 'padding-left')).toBe('10px');
  });

  it('should return null from Utils.getElementProp() without an element', () => {
    expect(Utils.getElementProp(null as any, 'padding-left')).toBeNull();
  });

  it('should leave the padding out of Utils.innerSize()', () => {
    expect(Utils.innerSize(container, 'width')).toBe(500);
    expect(Utils.innerSize(container, 'height')).toBe(200);
  });

  it('should return 0 from Utils.innerSize() for a hidden element', () => {
    setClientSize(0, 0);

    expect(Utils.innerSize(container, 'width')).toBe(0);
    expect(Utils.innerSize(container, 'height')).toBe(0);
  });

  it('should leave the padding out of the viewport width of the grid', () => {
    const grid = new SlickGrid<any, Column>(container, [], [{ id: 'a', field: 'a', name: 'a' }], {});

    expect(grid.getViewportWidth()).toBe(500);
    grid.destroy(true);
  });

  describe('grid layout', () => {
    const createGrid = (cssText: string) => {
      const style = document.createElement('style');
      style.textContent = '.slick-header-root, .slick-content-root { position: absolute; }';
      document.body.appendChild(style);
      container.style.cssText = cssText;
      return new SlickGrid<any, Column>(container, [], [{ id: 'a', field: 'a', name: 'a' }], { showColumnHeader: false });
    };
    const root = (name: string) => container.querySelector<HTMLDivElement>(`.slick-${name}-root`)!;

    it('should keep the header and the rows inside the padding', () => {
      createGrid('height: 200px; padding: 5px 20px 3px 10px');

      expect(root('header').style.width).toBe('calc(100% - 30px)');
      expect(root('content').style.width).toBe('calc(100% - 30px)');
      expect(root('content').style.top).toBe('5px');
    });

    it('should use the full width without padding', () => {
      createGrid('height: 200px');

      expect(root('header').style.width).toBe('100%');
      expect(root('content').style.width).toBe('100%');
      expect(root('content').style.top).toBe('0px');
    });

    it('should subtract the vertical padding of a border-box container only once', () => {
      const grid = createGrid('box-sizing: border-box; height: 200px; padding: 5px 0 3px; border: 1px solid black');

      expect(grid.getViewportHeight()).toBe(190);
    });
  });
});
