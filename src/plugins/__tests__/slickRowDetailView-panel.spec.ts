import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Column, GridOption } from '../../models';
import { SlickDataView } from '../../slick.dataview';
import { SlickGrid } from '../../slick.grid';
import { SlickRowDetailView } from '../slick.rowdetailview';

// Panel lifecycle checks run against a real grid and DataView. An expanded row is one row whose height grows by
// the panel height. Panel placement, line-height and horizontal scroll need a layout engine and stay in Cypress
// (cypress/e2e/quirk-row-detail-panel.cy.ts).
describe('SlickRowDetailView panel lifecycle', () => {
  // panelRows: 3 with rowHeight: 25 gives a panel of ceil(3 * 2 * 13 / 25) * 25 = 100px
  const PANEL_HEIGHT = 100;

  let container: HTMLDivElement;
  let grid: SlickGrid<any, Column>;
  let dataView: SlickDataView;
  let detail: SlickRowDetailView;

  const createGrid = (gridOptions: GridOption = {}) => {
    container = document.createElement('div');
    document.body.appendChild(container);
    dataView = new SlickDataView();
    detail = new SlickRowDetailView({
      panelRows: 3,
      // the self-closing input serializes without its slash, so a saved snapshot never equals the template
      // and saveDetailView must stop the next render from re-rendering the panel with it
      preTemplate: () => '<input class="detail-input" /><button class="detail-button">Click</button><div class="detail-note">Note</div>',
      process: () => Promise.resolve(),
    });
    grid = new SlickGrid(container, dataView, [
      detail.getColumnDefinition() as Column,
      { id: 'name', field: 'name', name: 'Name', width: 400 },
    ], { rowHeight: 25, enableColumnReorder: false, devMode: {}, ...gridOptions });
    grid.registerPlugin(detail);
    dataView.setItems(Array.from({ length: 30 }, (_, id) => ({ id, name: `Row ${id}` })));
    detail.expandDetailView(dataView.getItemById(1));
    grid.render();
  };

  const panelOf = (id: number | string) => container.querySelector<HTMLElement>(`.row-detail-${id}`);

  afterEach(() => {
    grid?.destroy(true);
    container?.remove();
    vi.restoreAllMocks();
  });

  describe('async response with a replacement item', () => {
    const notifyReplacement = (id = 1) => {
      const replacement = { ...dataView.getItemById(id), name: 'Loaded' };
      detail.onAsyncResponse.notify({ item: replacement, detailView: '<h4>Loaded detail</h4>' } as any);
      grid.render();
    };

    it('renders the detail view of the replacement item', () => {
      createGrid();
      notifyReplacement();

      expect(panelOf(1)!.querySelector('h4')!.textContent).toBe('Loaded detail');
    });

    it('tracks the replacement item as the expanded row', () => {
      createGrid();
      notifyReplacement();

      expect(detail.getExpandedRows()[0]).toBe(dataView.getItemById(1));
    });

    it('restores the base row height of the replacement item on collapseAll', () => {
      createGrid();
      notifyReplacement();

      detail.collapseAll();

      expect(dataView.getLength()).toBe(30);
      expect(grid.getRowHeight(dataView.getRowById(1)!)).toBe(25);
    });

    it('removes the panel of the replacement item on collapseAll', () => {
      createGrid();
      notifyReplacement();

      detail.collapseAll();
      grid.render();

      expect(container.querySelector('.slick-row-detail-container')).toBeNull();
    });

    // a render re-syncs the expanded rows that are in the rendered range, so only a row outside it
    // (the response arrived after the user scrolled away) relies on onAsyncResponse swapping the item
    describe('for a row outside the rendered range', () => {
      const expandOffscreenRow = () => {
        createGrid();
        detail.expandDetailView(dataView.getItemById(25));
        notifyReplacement(25);
      };

      it('tracks the replacement item as the expanded row', () => {
        expandOffscreenRow();

        expect(detail.getExpandedRows()[1]).toBe(dataView.getItemById(25));
      });

      it('keeps the replacement item in the DataView on collapseAll', () => {
        expandOffscreenRow();

        detail.collapseAll();

        expect(dataView.getItemById(25).name).toBe('Loaded');
      });
    });
  });

  describe('saveDetailView on a mounted detail', () => {
    it('keeps the live input element', () => {
      createGrid();
      const input = panelOf(1)!.querySelector('.detail-input');

      detail.saveDetailView(dataView.getItemById(1));
      grid.render();

      expect(panelOf(1)!.querySelector('.detail-input')).toBe(input);
    });

    it('keeps the typed input value', () => {
      createGrid();
      const input = panelOf(1)!.querySelector<HTMLInputElement>('.detail-input')!;
      input.value = 'Keep this value';

      detail.saveDetailView(dataView.getItemById(1));
      grid.render();

      expect(panelOf(1)!.querySelector<HTMLInputElement>('.detail-input')!.value).toBe('Keep this value');
    });

    it('keeps the event listeners bound to the detail content', () => {
      createGrid();
      const click = vi.fn();
      panelOf(1)!.querySelector('.detail-button')!.addEventListener('click', click);

      detail.saveDetailView(dataView.getItemById(1));
      grid.render();
      panelOf(1)!.querySelector<HTMLButtonElement>('.detail-button')!.click();

      expect(click).toHaveBeenCalledOnce();
    });
  });

  describe('expanded row', () => {
    it('adds no item to the DataView and no flag to the item', () => {
      createGrid();

      expect(dataView.getLength()).toBe(30);
      expect(Object.keys(dataView.getItemById(1))).toEqual(['id', 'name']);
    });

    it('grows the row by the panel height', () => {
      createGrid();

      expect(grid.getRowHeight(dataView.getRowById(1)!)).toBe(25 + PANEL_HEIGHT);
    });

    it('mounts the panel inside its own row, right below the cells', () => {
      createGrid();
      const panel = panelOf(1)!;

      expect(panel.parentElement!.classList.contains('slick-row-detail-expanded')).toBe(true);
      expect(panel.style.top).toBe('25px');
      expect(panel.style.height).toBe(`${PANEL_HEIGHT}px`);
    });

    it('moves the next row down by the panel height', () => {
      createGrid();

      expect(grid.getRowTop(dataView.getRowById(2)!)).toBe(2 * 25 + PANEL_HEIGHT);
    });
  });

  describe('maxRows', () => {
    // a toggle click expands inside a DataView batch
    const expandRow2InBatch = () => {
      detail.setOptions({ maxRows: 2 });
      dataView.beginUpdate();
      detail.expandDetailView(dataView.getItemById(2));
      dataView.endUpdate();
      grid.render();
    };

    it('caps the panel height', () => {
      createGrid();
      expandRow2InBatch();

      expect(panelOf(2)!.style.height).toBe(`${2 * 25}px`);
    });

    it('grows the row by the capped panel height only', () => {
      createGrid();
      expandRow2InBatch();

      expect(grid.getRowHeight(dataView.getRowById(2)!)).toBe(3 * 25);
      expect(dataView.getLength()).toBe(30);
    });

    it('restores the base row height on collapse', () => {
      createGrid();
      expandRow2InBatch();

      detail.collapseDetailView(dataView.getItemById(2));

      expect(grid.getRowHeight(dataView.getRowById(2)!)).toBe(25);
    });

    it('removes the panel on collapse', () => {
      createGrid();
      expandRow2InBatch();

      detail.collapseDetailView(dataView.getItemById(2));
      grid.render();

      expect(panelOf(2)).toBeNull();
    });
  });

  describe('variable row heights', () => {
    // a user rowHeightProvider makes the parent row 60px tall, the plugin adds the panel height on top of it
    const createVariableHeightGrid = () => createGrid({
      enableVariableRowHeight: true,
      rowHeightProvider: (_grid: any, _row: number, item: any) => (item?.id === 1 ? 60 : undefined),
    } as GridOption);

    it('adds the panel height to the height from the user provider', () => {
      createVariableHeightGrid();

      expect(grid.getRowHeight(dataView.getRowById(1)!)).toBe(60 + PANEL_HEIGHT);
    });

    it('starts the panel below the taller cells', () => {
      createVariableHeightGrid();

      expect(panelOf(1)!.style.top).toBe('60px');
    });

    it('keeps the panel height', () => {
      createVariableHeightGrid();

      expect(panelOf(1)!.style.height).toBe(`${PANEL_HEIGHT}px`);
    });
  });
});
