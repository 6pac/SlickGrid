import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Column, GridOption } from '../../models';
import { SlickGrid } from '../../slick.grid';
import { SlickGridMenu } from '../slick.gridmenu';

// Logic checks ported from cypress/e2e/quirk-grid-menu-flex.cy.ts, run against a real grid DOM.
// The flex widths, hit-testing, scrollbar gutter and drag checks need a layout engine and stay in Cypress.
describe('SlickGridMenu layout', () => {
  const columns: Column[] = [{ id: 'a', field: 'a', name: 'A', width: 100 }];

  let container: HTMLDivElement;
  let grid: SlickGrid<any, Column>;
  let menu: SlickGridMenu;

  const createGridMenu = (gridOptions: GridOption) => {
    container = document.createElement('div');
    document.body.appendChild(container);
    grid = new SlickGrid<any, Column>(container, [], columns.map((column) => ({ ...column })), { devMode: {}, ...gridOptions });
    menu = new SlickGridMenu(grid.getColumns(), grid, grid.getOptions());
  };

  afterEach(() => {
    menu?.destroy();
    grid?.destroy(true);
    container?.remove();
    vi.restoreAllMocks();
  });

  describe('pre-header placement without a pre-header panel', () => {
    it('warns that createPreHeaderPanel is required', () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
      createGridMenu({ gridMenu: { iconButtonContainer: 'preheader' } });

      expect(warn).toHaveBeenCalledWith(expect.stringMatching(/createPreHeaderPanel/));
    });

    it('places the menu slot beside the column header instead', () => {
      vi.spyOn(console, 'warn').mockImplementation(() => {});
      createGridMenu({ gridMenu: { iconButtonContainer: 'preheader' } });

      const slot = container.querySelector('.slick-gridmenu-container')!;
      expect(slot.parentElement).toBe(container.querySelector('.slick-header')!.parentElement);
    });

    it('still renders the menu button', () => {
      vi.spyOn(console, 'warn').mockImplementation(() => {});
      createGridMenu({ gridMenu: { iconButtonContainer: 'preheader' } });

      expect(container.querySelector('.slick-gridmenu-container .slick-gridmenu-button')).not.toBeNull();
    });
  });

  describe('hidden button', () => {
    it('creates no menu slot when showButton is false', () => {
      createGridMenu({ gridMenu: { showButton: false } });

      expect(container.querySelector('.slick-gridmenu-container')).toBeNull();
    });

    it('leaves the column header width untouched when showButton is false', () => {
      createGridMenu({ gridMenu: { showButton: false } });

      // the pre-flex layout always shrank the header with an inline `calc(100% - menuWidth)`
      expect(container.querySelector<HTMLElement>('.slick-header')!.style.width).toBe('');
    });
  });
});
