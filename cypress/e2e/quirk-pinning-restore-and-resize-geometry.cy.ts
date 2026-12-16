/**
 * Regression test for pinned-band geometry, in both reading directions.
 *
 * Removing and restoring permanent pinning while a sticky column is docked keeps every body
 * cell aligned with its header. Without the fix the leading pinned cell collapsed to a few
 * pixels, because its column rule was sized from the layout band width rather than the
 * rendered one.
 *
 * The companion resize-drag geometry is a unit test in src/__tests__/slickGrid-pinning-columns.spec.ts.
 *
 * Reported from Slickgrid-Universal (ghiscoding/slickgrid-universal#2782, commits c4112428 and
 * a490c253). The harness is served from this file via cy.intercept.
 */

const harnessHtml = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <title>Harness: pinning restore and resize geometry</title>
  <link rel="stylesheet" href="/dist/styles/css/slick-alpine-theme.css"/>
  <style> #myGrid { width: 700px; height: 300px; } </style>
</head>
<body>
<div id="myGrid"></div>
<script src="/dist/browser/slick.core.js"></script>
<script src="/dist/browser/slick.interactions.js"></script>
<script src="/dist/browser/slick.grid.js"></script>
<script>
  var params = new URLSearchParams(location.search);
  var rtl = params.get('rtl') === '1';
  if (rtl) { document.getElementById('myGrid').setAttribute('dir', 'rtl'); }
  var colCount = 12;
  var columns = [];
  for (var c = 0; c < colCount; c++) {
    columns.push({ id: 'c' + c, name: 'C' + c, field: 'f' + c, width: 100, minWidth: 30, sticky: c === 2 ? true : undefined });
  }
  var data = [];
  for (var r = 0; r < 30; r++) {
    var item = { id: r };
    for (var k = 0; k < colCount; k++) { item['f' + k] = 'r' + r + 'c' + k; }
    data.push(item);
  }
  var pinning = { columns: { left: ['c0'], right: ['c' + (colCount - 1)] } };
  window.grid = new Slick.Grid('#myGrid', data, columns, {
    enableCellNavigation: true,
    enableColumnReorder: false,
    rtl: rtl,
    pinning: pinning
  });

  function headerOf(id) { return document.getElementById(window.grid.getUID() + id); }

  window.misalignedCells = function () {
    var out = [];
    window.grid.getColumns().forEach(function (col, i) {
      var cell = document.querySelector('#myGrid .slick-row[data-row="1"] .slick-cell.l' + i);
      var header = headerOf(col.id);
      if (!cell || !header) { out.push(col.id + ' missing'); return; }
      var cb = cell.getBoundingClientRect(), hb = header.getBoundingClientRect();
      if (Math.abs(cb.left - hb.left) > 1.5 || Math.abs(cb.right - hb.right) > 1.5) {
        out.push(col.id + ' cell ' + Math.round(cb.left) + '..' + Math.round(cb.right) + ' header ' + Math.round(hb.left) + '..' + Math.round(hb.right));
      }
    });
    return out;
  };

  window.scrollProxy = function (amount) {
    document.querySelector('#myGrid .slick-docking-horizontal-scroller').scrollLeft = rtl ? -amount : amount;
  };
  window.stickyDocked = function () { return headerOf('c2').classList.contains('slick-column-sticky'); };
  window.clearPinning = function () { window.grid.setOptions({ pinning: null }); };
  window.restorePinning = function () { window.grid.setOptions({ pinning: pinning }); };

</script>
</body>
</html>`;

const visit = (query: string) => {
  cy.intercept('GET', '/quirk-pinning-restore-and-resize-geometry-harness.html*', {
    headers: { 'content-type': 'text/html' },
    body: harnessHtml,
  });
  cy.visit(`${Cypress.config('baseUrl')}/quirk-pinning-restore-and-resize-geometry-harness.html?${query}`);
  cy.window().its('grid').should('exist');
};

describe('Quirk - pinned band geometry after restoring pinning', () => {
  [false, true].forEach((rtl) => {
    const dir = rtl ? 'rtl' : 'ltr';

    it(`keeps cells aligned with their headers after pinning is removed and restored with a docked sticky (${dir})`, () => {
      visit(`rtl=${rtl ? 1 : 0}`);
      cy.window().then((win: any) => win.scrollProxy(400));
      cy.window().should((win: any) => {
        expect(win.stickyDocked(), 'precondition: the sticky column is docked').to.eq(true);
        expect(win.misalignedCells(), 'precondition: aligned before the change').to.deep.eq([]);
      });
      cy.window().then((win: any) => win.clearPinning());
      cy.window().then((win: any) => win.restorePinning());
      cy.window().should((win: any) => {
        expect(win.stickyDocked(), 'the sticky column is still docked').to.eq(true);
        expect(win.misalignedCells(), 'cells aligned with headers after restore').to.deep.eq([]);
      });
    });
  });
});
