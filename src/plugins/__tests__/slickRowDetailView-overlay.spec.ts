import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Column, GridOption } from '../../models';
import { SlickDataView } from '../../slick.dataview';
import { SlickGrid } from '../../slick.grid';
import { SlickRowDetailView } from '../slick.rowdetailview';

// Overlay lifecycle checks ported from cypress/e2e/quirk-row-detail-overlay.cy.ts, run against a real grid and DataView.
// Panel placement, line-height and horizontal scroll need a layout engine and stay in Cypress.
describe('SlickRowDetailView overlay lifecycle', () => {
  // panelRows: 3 with rowHeight: 25 reserves ceil(3 * 2 * 13 / 25) = 4 padding rows below the parent
  const PADDING_ROWS = 4;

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

    it('removes every padding row of the replacement item on collapseAll', () => {
      createGrid();
      notifyReplacement();

      detail.collapseAll();

      expect(dataView.getLength()).toBe(30);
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

  describe('maxRows', () => {
    // a toggle click expands inside a DataView batch, so the padding rows must be capped before they are inserted
    // row 2 is used because jsdom has no viewport height, so only the row buffer below row 1's padding is rendered
    const expandRow2InBatch = () => {
      detail.setOptions({ maxRows: 2 });
      dataView.beginUpdate();
      detail.expandDetailView(dataView.getItemById(2));
      dataView.endUpdate();
      grid.render();
    };

    it('caps the padding size of the item', () => {
      createGrid();
      expandRow2InBatch();

      expect(dataView.getItemById(2)._sizePadding).toBe(2);
    });

    it('inserts only the capped padding rows', () => {
      createGrid();
      const baseLength = dataView.getLength(); // 30 items plus the padding rows of row 1
      expandRow2InBatch();

      expect(dataView.getLength()).toBe(baseLength + 2);
    });

    it('sizes the panel to the capped padding rows', () => {
      createGrid();
      expandRow2InBatch();

      expect(panelOf(2)!.style.height).toBe(`${2 * 25}px`);
    });

    it('removes every padding row on collapse', () => {
      createGrid();
      const baseLength = dataView.getLength();
      expandRow2InBatch();

      detail.collapseDetailView(dataView.getItemById(2));

      expect(dataView.getLength()).toBe(baseLength);
    });

    it('leaves no orphan padding row past the cap', () => {
      createGrid();
      expandRow2InBatch();

      detail.collapseDetailView(dataView.getItemById(2));

      expect(dataView.getItemById('2.3')).toBeUndefined();
    });
  });

  describe('variable row heights', () => {
    // the parent row is 60px tall and its second padding row 40px, the other padding rows keep the default 25px
    const createVariableHeightGrid = () => createGrid({
      enableVariableRowHeight: true,
      rowHeightProvider: (_grid: any, _row: number, item: any) => ({ 1: 60, '1.2': 40 } as Record<string, number>)[item?.id],
    } as GridOption);

    it('starts the panel below the taller parent row', () => {
      createVariableHeightGrid();
      const parentRow = dataView.getRowById(1)!;

      expect(panelOf(1)!.style.top).toBe(`${grid.getRowTop(parentRow) + 60}px`);
    });

    it('sizes the panel from the heights of its padding rows', () => {
      createVariableHeightGrid();

      expect(panelOf(1)!.style.height).toBe(`${(PADDING_ROWS - 1) * 25 + 40}px`);
    });
  });
});
