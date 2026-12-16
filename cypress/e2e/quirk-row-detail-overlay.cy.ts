const overlayHarness = (gridOptions = 'pinning: { rows: { bottom: [{ id: 0 }] } }', extraColumns = '') => `<!doctype html>
<html><head>
  <link rel="stylesheet" href="/dist/styles/css/slick.grid.css">
  <link rel="stylesheet" href="/dist/styles/css/slick-default-theme.css">
  <link rel="stylesheet" href="/dist/styles/css/slick.rowdetailview.css">
</head><body>
<div id="grid" style="width:600px;height:240px"></div>
<script src="/dist/browser/slick.core.js"></script>
<script src="/dist/browser/slick.interactions.js"></script>
<script src="/dist/browser/slick.grid.js"></script>
<script src="/dist/browser/slick.dataview.js"></script>
<script src="/dist/browser/plugins/slick.rowdetailview.js"></script>
<script>
  var dataView = new Slick.Data.DataView();
  var detail = new Slick.Plugins.RowDetailView({
    panelRows: 3,
    preTemplate: function() { return '<input class="detail-input"><button class="detail-button">Click</button><div class="detail-note">Note</div>'; },
    process: function() { return Promise.resolve(); }
  });
  var grid = new Slick.Grid('#grid', dataView, [
    detail.getColumnDefinition(), { id: 'name', field: 'name', name: 'Name', width: 400 }${extraColumns}
  ], { rowHeight: 25, enableColumnReorder: false, ${gridOptions} });
  grid.registerPlugin(detail);
  dataView.setItems(Array.from({ length: 30 }, function(_, id) { return { id: id, name: 'Row ' + id }; }));
  detail.expandDetailView(dataView.getItemById(1));
  window.grid = grid; window.dataView = dataView; window.detail = detail;
</script></body></html>`;

// panelRows: 3 with rowHeight: 25 reserves ceil(3 * 2 * 13 / 25) = 4 padding rows below the parent
const PADDING_ROWS = 4;

const visitHarness = (gridOptions?: string, extraColumns?: string) => {
  cy.intercept('GET', '/row-detail-overlay-harness.html', {
    headers: { 'content-type': 'text/html' }, body: overlayHarness(gridOptions, extraColumns),
  });
  cy.visit('/row-detail-overlay-harness.html');
  cy.get('.slick-row-detail-container.row-detail-1 .detail-input').should('exist');
  cy.get('.slick-row-detail-container.row-detail-1').should(($panel) => {
    expect($panel).to.have.attr('class', 'slick-row-detail-container row-detail-1');
    expect($panel.parent()).to.have.class('grid-canvas');
    expect($panel.children()).to.have.length(3);
    expect($panel.find('.detail-container, .innerDetailView_1')).to.have.length(0);
  });
};

const rowRect = (win: any, id: number | string) => win.grid.getRowCache()[win.dataView.getRowById(id)].rowNode[0].getBoundingClientRect();
const panelRect = (win: any, id: number | string) => win.document.querySelector(`.row-detail-${id}`).getBoundingClientRect();

describe('Row Detail overlay lifecycle', () => {
  it('places the panel over its padding rows, also when the parent is pinned', () => {
    visitHarness();
    cy.window().then((win: any) => {
      // the bottom-pinned row 0 shifts every row above it; the panel follows the padding rows
      expect(Math.abs(panelRect(win, 1).top - rowRect(win, 1).bottom)).to.be.lessThan(1);
      expect(Math.abs(panelRect(win, 1).top - rowRect(win, '1.1').top)).to.be.lessThan(1);
      expect(panelRect(win, 1).height).to.equal(PADDING_ROWS * 25);

      // a pinned parent sits in the band while its padding rows stay in the scrolling area
      win.grid.setOptions({ pinning: { rows: { top: [{ id: 1 }] } } });
      win.grid.scrollTo(0);
      win.grid.render();
      expect(Math.abs(panelRect(win, 1).top - rowRect(win, '1.1').top)).to.be.lessThan(1);
      expect(panelRect(win, 1).top).to.be.at.least(rowRect(win, 1).bottom - 1);

      // the panel leaves with its padding rows instead of staying under the band over other rows
      win.grid.scrollTo(400);
      win.grid.render();
      expect(win.document.querySelector('.row-detail-1')).to.equal(null);
      win.grid.scrollTo(0);
      win.grid.render();
      expect(Math.abs(panelRect(win, 1).top - rowRect(win, '1.1').top)).to.be.lessThan(1);
    });
  });

  it('applies the panel line-height to every top-level element of the template', () => {
    visitHarness();
    cy.window().then((win: any) => {
      const panel = win.document.querySelector('.row-detail-1');
      expect(win.getComputedStyle(panel).lineHeight, 'panel line-height').to.equal('13px');
      // the former content wrapper carried the 13px line-height, so every top-level element inherited it;
      // a rule on the first child only would leave the later ones (and the panel itself) at "normal"
      expect(win.getComputedStyle(panel.querySelector('.detail-note')).lineHeight, 'last top-level element').to.equal('13px');
      expect(win.getComputedStyle(panel.querySelector('.detail-input')).verticalAlign, 'no vertical-align forced on a leading form control').to.equal('baseline');
    });
  });

  it('keeps the panel within the viewport while scrolling horizontally with pinned columns', () => {
    visitHarness('pinning: { columns: { left: 1 } }', ', { id: "extra", field: "name", name: "Extra", width: 600 }');
    cy.window().then((win: any) => win.grid.scrollCellIntoView(1, 2));
    cy.window().should((win: any) => {
      const viewport = win.grid.getViewportNode().getBoundingClientRect();
      expect(win.grid.getCanvases()[0].getBoundingClientRect().left).to.be.lessThan(viewport.left); // the canvas did scroll
      const panel = panelRect(win, 1);
      expect(Math.abs(panel.left - viewport.left)).to.be.lessThan(1);
      expect(panel.right).to.be.at.most(viewport.right + 1);
    });
  });
});
