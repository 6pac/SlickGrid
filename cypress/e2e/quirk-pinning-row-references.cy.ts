/**
 * Regression test for the bottom band order of sticky and permanent rows.
 *
 * The bottom band mirrors the top band: a docked sticky row sits inside (above) the permanent
 * bottom row, and the permanent row stays on the viewport edge. Row references, pinning removal
 * and the band layout offsets are covered by src/__tests__/slickGrid-pinning-rows.spec.ts; this
 * spec keeps the rendered rectangle checks, which need real browser layout.
 */

const harnessHtml = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <title>Harness: bottom band order</title>
  <link rel="stylesheet" href="/dist/styles/css/slick-alpine-theme.css"/>
  <style> .g { width: 600px; height: 250px; } </style>
</head>
<body>
<div id="gridB" class="g"></div>
<div id="checkResults" style="white-space:pre; font-family:monospace;"></div>
<script src="/dist/browser/slick.core.js"></script>
<script src="/dist/browser/slick.interactions.js"></script>
<script src="/dist/browser/slick.grid.js"></script>
<script>
  var N = 40;
  var columns = [
    { id: 'id', name: 'Id', field: 'id', width: 80 },
    { id: 'a', name: 'A', field: 'a', width: 200 }
  ];
  function makeData() {
    var d = [];
    for (var i = 0; i < N; i++) { d.push({ id: i, a: 'row-' + i }); }
    return d;
  }
  var base = { enableCellNavigation: true, enableColumnReorder: false, rowHeight: 25 };

  // Permanent bottom row + sticky bottom row.
  var gridB = new Slick.Grid('#gridB', makeData(), columns, Object.assign({
    pinning: { rows: { bottom: [N - 1] } },
    stickyRows: { bottom: [20] }
  }, base));
  window.gridB = gridB;

  window.runChecks = function runChecks() {
    var out = [], pass = true;
    function check(label, ok, detail) {
      pass = pass && ok;
      out.push((ok ? 'PASS ' : 'FAIL ') + label + (detail ? ' [' + detail + ']' : ''));
    }
    function rect(el) { return el ? el.getBoundingClientRect() : null; }

    // Sticky bottom row (20, below the fold at scrollTop 0) sits inside the permanent bottom row
    var stickyRect = rect(document.querySelector('#gridB .slick-docking-overlay .slick-row[data-row="20"]'));
    var permanentRect = rect(document.querySelector('#gridB .slick-docking-overlay .slick-row[data-row="' + (N - 1) + '"]'));
    var vp = rect(gridB.getViewportNode());
    check('permanent last row is docked at the viewport edge', !!permanentRect && Math.abs(permanentRect.bottom - vp.bottom) < 1, permanentRect ? 'bottom ' + permanentRect.bottom + ' vp ' + vp.bottom : 'missing');
    check('sticky row sits above the permanent row', !!stickyRect && !!permanentRect && Math.abs(stickyRect.bottom - permanentRect.top) < 1,
      stickyRect && permanentRect ? 'sticky ' + Math.round(stickyRect.top) + '-' + Math.round(stickyRect.bottom) + ' permanent ' + Math.round(permanentRect.top) + '-' + Math.round(permanentRect.bottom) : 'missing');

    out.push(pass ? '\\nALL CHECKS PASSED' : '\\nCHECKS FAILED');
    document.getElementById('checkResults').textContent = out.join('\\n');
    return pass;
  };
</script>
</body>
</html>`;

describe('Quirk - bottom band order of sticky and permanent rows', { retries: 1 }, () => {
  it('should stack a sticky bottom row directly above the permanent bottom row at the viewport edge', () => {
    cy.intercept('GET', '/quirk-pinning-row-references-harness.html', {
      headers: { 'content-type': 'text/html' },
      body: harnessHtml,
    });
    cy.visit(`${Cypress.config('baseUrl')}/quirk-pinning-row-references-harness.html`);
    cy.window().its('gridB').should('exist');

    cy.window().then((win: any) => {
      const ok = win.runChecks();
      const detail = win.document.getElementById('checkResults').textContent;
      expect(ok, `in-page bottom band self-checks:\n${detail}`).to.eq(true);
    });
    cy.get('#checkResults').should('contain', 'ALL CHECKS PASSED');
  });
});
