/**
 * Regression tests for the contracts of the column-pinning option that need a real layout.
 * The width rejection and pin-tracking contracts are unit tests in
 * src/__tests__/slickGrid-pinning-columns.spec.ts.
 *
 * - `resizeCanvas()` places right-pinned header, filter and footer cells at the new edge after
 *   the container changed width without any docking change.
 * - A grid created with `rtl: true` on a left-to-right page applies its own direction before its
 *   headers are built, so the trailing band is placed at the physical left edge.
 */

const harnessHtml = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <title>Harness: pinning option contracts</title>
  <link rel="stylesheet" href="/dist/styles/css/slick-alpine-theme.css"/>
</head>
<body>
<div id="hosts"></div>
<div id="checkResults" style="white-space:pre; font-family:monospace;"></div>
<script src="/dist/browser/slick.core.js"></script>
<script src="/dist/browser/slick.interactions.js"></script>
<script src="/dist/browser/slick.grid.js"></script>
<script>
  function makeColumns(n, w, extra) {
    var c = [];
    for (var i = 0; i < n; i++) {
      c.push(Object.assign({ id: 'c' + i, name: 'C' + i, field: 'c' + i, width: w }, extra ? extra(i) || {} : {}));
    }
    return c;
  }
  function makeData(columns, rows) {
    var d = [];
    for (var r = 0; r < rows; r++) {
      var item = { id: r };
      columns.forEach(function (c) { item[c.field] = r + '.' + c.field; });
      d.push(item);
    }
    return d;
  }
  function makeGrid(id, width, columns, options) {
    var old = document.getElementById(id);
    if (old) { old.remove(); }
    var host = document.createElement('div');
    host.id = id;
    host.style.cssText = 'width:' + width + 'px;height:220px;position:relative;';
    document.getElementById('hosts').appendChild(host);
    var base = { enableCellNavigation: true, enableColumnReorder: false, rowHeight: 25,
      errorCallback: function () {} };
    return new Slick.Grid(host, makeData(columns, 30), columns, Object.assign(base, options));
  }
  function edgeGap(host, selector) {
    var vr = host.querySelector('.slick-viewport').getBoundingClientRect();
    var els = host.querySelectorAll(selector);
    if (!els.length) { return null; }
    var gap = Infinity;
    for (var i = 0; i < els.length; i++) { gap = Math.min(gap, vr.right - els[i].getBoundingClientRect().right); }
    return Math.round(gap * 100) / 100;
  }

  window.runChecks = function runChecks(name) {
    var out = [], pass = true;
    function check(label, ok, detail) {
      pass = pass && ok;
      out.push((ok ? 'PASS ' : 'FAIL ') + name + ': ' + label + (detail ? ' [' + detail + ']' : ''));
    }

    if (name === 'resize') {
      var g4 = makeGrid('g4', 700, makeColumns(20, 100), { showHeaderRow: true, headerRowHeight: 30, createFooterRow: true, showFooterRow: true,
        pinning: { columns: { left: 0, right: 2 } } });
      var host = document.getElementById('g4');
      // The viewport box includes its vertical scrollbar, so the band's edge is measured against
      // the body cells, which sit at the visible edge in every browser.
      var vp = host.querySelector('.slick-viewport');
      var scrollbar = vp.offsetWidth - vp.clientWidth;
      var bodyGap = edgeGap(host, '.slick-row[data-row="2"] .slick-pinned-right-cells');
      check('the right band starts at the viewport edge, inside the scrollbar', bodyGap !== null && bodyGap >= -1 && bodyGap <= scrollbar + 1, bodyGap + ' vs scrollbar ' + scrollbar);
      host.style.width = '520px';
      g4.resizeCanvas();
      bodyGap = edgeGap(host, '.slick-row[data-row="2"] .slick-pinned-right-cells');
      check('after a narrower container the right band follows the viewport edge', bodyGap !== null && bodyGap >= -1 && bodyGap <= scrollbar + 1, bodyGap + ' vs scrollbar ' + scrollbar);
      var parts = { header: '.slick-header-column.slick-column-pinned-right', filter: '.slick-headerrow-column.slick-column-pinned-right', footer: '.slick-footerrow-column.slick-column-pinned-right' };
      Object.keys(parts).forEach(function (part) {
        var gap = edgeGap(host, parts[part]);
        check('after a narrower container the right-pinned ' + part + ' cells sit where the body cells sit', gap !== null && Math.abs(gap - bodyGap) < 1, gap + ' vs body ' + bodyGap);
      });
      g4.destroy();
    }

    if (name === 'rtlOnLtrPage') {
      var g5 = makeGrid('g5', 700, makeColumns(20, 100), { rtl: true, showHeaderRow: true, headerRowHeight: 30, pinning: { columns: { left: 0, right: 2 } } });
      var rtlHost = document.getElementById('g5');
      var rtlVp = rtlHost.querySelector('.slick-viewport');
      var rtlScrollbar = rtlVp.offsetWidth - rtlVp.clientWidth;
      var vr = rtlVp.getBoundingClientRect();
      var leftGap = function (selector) {
        var els = rtlHost.querySelectorAll(selector), gap = Infinity;
        for (var i = 0; i < els.length; i++) { gap = Math.min(gap, els[i].getBoundingClientRect().left - vr.left); }
        return els.length ? Math.round(gap * 100) / 100 : null;
      };
      check('the container carries its own direction', getComputedStyle(rtlHost).direction === 'rtl' && document.documentElement.dir !== 'rtl');
      var bodyLeft = leftGap('.slick-row[data-row="2"] .slick-pinned-right-cells');
      check('the trailing band starts at the physical left edge, inside the scrollbar', bodyLeft !== null && bodyLeft >= -1 && bodyLeft <= rtlScrollbar + 1, bodyLeft + ' vs scrollbar ' + rtlScrollbar);
      check('trailing-band headers sit where the body cells sit', Math.abs(leftGap('.slick-header-column.slick-column-pinned-right') - bodyLeft) < 1, leftGap('.slick-header-column.slick-column-pinned-right') + ' vs body ' + bodyLeft);
      check('trailing-band filter cells sit where the body cells sit', Math.abs(leftGap('.slick-headerrow-column.slick-column-pinned-right') - bodyLeft) < 1, leftGap('.slick-headerrow-column.slick-column-pinned-right') + ' vs body ' + bodyLeft);
      g5.destroy();
    }

    out.push(pass ? '\\nALL CHECKS PASSED' : '\\nCHECKS FAILED');
    document.getElementById('checkResults').textContent = out.join('\\n');
    return pass;
  };
</script>
</body>
</html>`;

describe('Quirk - pinning option contracts', { retries: 1 }, () => {
  const run = (name: string) => {
    cy.intercept('GET', '/quirk-pinning-option-contracts-harness.html', { headers: { 'content-type': 'text/html' }, body: harnessHtml });
    cy.visit(`${Cypress.config('baseUrl')}/quirk-pinning-option-contracts-harness.html`);
    cy.window().its('Slick').should('exist');
    cy.window().then((win: any) => {
      const ok = win.runChecks(name);
      const detail = win.document.getElementById('checkResults').textContent;
      expect(ok, `in-page self-checks (${name}):\n${detail}`).to.eq(true);
    });
    cy.get('#checkResults').should('contain', 'ALL CHECKS PASSED');
  };

  it('places right-pinned chrome at the new edge after the container is resized', () => run('resize'));
  it('lays out an rtl grid on a left-to-right page from its own direction', () => run('rtlOnLtrPage'));
});
