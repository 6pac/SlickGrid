/**
 * Formatter dual dispatch (DataProvider Phase 3).
 *
 * Renders the same page three times - item-convention formatters, flagged DataProvider formatters, and
 * unflagged DataProvider formatters under `defaultFormatterApi: 'dp'` - over a plain array and a grouped
 * DataView, and checks every rendered cell is identical across the three, including after edits, row
 * updates, the add-new row (`callForUnloadedRows`), row metadata formatter overrides and asyncPostRender.
 *
 * Then checks `logDeprecatedMethods`: off by default; on, an item-convention formatter logs one upgrade
 * message per column, a flagged one logs nothing, and an unflagged one running by the 'dp' default is
 * told to add the flag.
 */

const harnessHtml = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <title>Harness: formatter dual dispatch</title>
  <link rel="stylesheet" href="/dist/styles/css/slick-alpine-theme.css"/>
  <style> .grid { width: 900px; height: 700px; } </style>
</head>
<body>
<div id="grids"></div>
<div id="checkResults" style="white-space:pre; font-family:monospace;"></div>
<script src="/dist/browser/slick.core.js"></script>
<script src="/dist/browser/slick.interactions.js"></script>
<script src="/dist/browser/slick.grid.js"></script>
<script src="/dist/browser/slick.dataview.js"></script>
<script src="/dist/browser/slick.groupitemmetadataprovider.js"></script>
<script src="/dist/browser/slick.formatters.js"></script>
<script src="/dist/browser/slick.editors.js"></script>
<script>
  var ROWS = 16;

  function makeItems() {
    var items = [];
    for (var i = 0; i < ROWS; i++) {
      items.push({ id: i, title: 'Task ' + i, effort: i * 5, pct: (i * 7) % 100, done: i % 3 === 0, team: i % 2 ? 'B' : 'A' });
    }
    return items;
  }

  // the same formatters in both conventions
  var itemFormatters = {
    title: function titleItem(row, cell, value, columnDef, item) { return '<b>' + value + '</b> (' + item.effort + ')'; },
    effort: function effortItem(row, cell, value, columnDef, item) { return item.done ? '<i>' + value + '</i>' : String(value); },
    override: function overrideItem(row, cell, value, columnDef, item) { return 'meta:' + item.title; },
    action: Object.assign(function actionItem(row, cell, value, columnDef, item) { return item ? 'del' : 'add'; }, { callForUnloadedRows: true })
  };
  var dpFormatters = {
    title: function titleDP(row, cell, value, columnDef, grid, dp) { return '<b>' + value + '</b> (' + dp.getValueByColName(row, 'effort') + ')'; },
    effort: function effortDP(row, cell, value, columnDef, grid, dp) { return dp.getValueByColName(row, 'done') ? '<i>' + value + '</i>' : String(value); },
    override: function overrideDP(row, cell, value, columnDef, grid, dp) { return 'meta:' + dp.getValueByColName(row, 'title'); },
    action: function actionDP(row, cell, value, columnDef, grid, dp, hasRow) { return hasRow ? 'del' : 'add'; }
  };
  function itemPostRender(node, row, item) { node.textContent = 'post:' + item.title; }
  function dpPostRender(node, row, grid) { node.textContent = 'post:' + grid.getDataProvider().getValueByColName(row, 'title'); }

  function formattersFor(mode) {
    if (mode === 'item') { return { f: itemFormatters, post: itemPostRender }; }
    var f = {};
    Object.keys(dpFormatters).forEach(function (key) {
      var fn = function () { return dpFormatters[key].apply(this, arguments); };
      if (key === 'action') { fn.callForUnloadedRows = true; }
      f[key] = mode === 'dp-flagged' ? Slick.markDPFormatter(fn) : fn;
    });
    var post = function () { return dpPostRender.apply(this, arguments); };
    if (mode === 'dp-flagged') { post.usesDataProvider = true; }
    return { f: f, post: post };
  }

  function makeColumns(mode) {
    var set = formattersFor(mode);
    return [
      { id: 'title', name: 'Title', field: 'title', width: 160, formatter: set.f.title, editor: Slick.Editors.Text },
      { id: 'effort', name: 'Effort', field: 'effort', width: 90, formatter: set.f.effort },
      { id: 'pct', name: 'Pct', field: 'pct', width: 90, formatter: Slick.Formatters.PercentComplete },
      { id: 'plain', name: 'Plain', field: 'team', width: 70 },
      { id: 'post', name: 'Post', field: 'title', width: 110, asyncPostRender: set.post },
      { id: 'action', name: 'Action', field: 'id', width: 70, formatter: set.f.action }
    ];
  }

  function makeGrid(kind, mode, extraOptions) {
    var host = document.createElement('div');
    host.className = 'grid';
    host.id = 'grid-' + kind + '-' + mode;
    document.getElementById('grids').appendChild(host);
    var items = makeItems();
    var columns = makeColumns(mode);
    var overrideFormatter = formattersFor(mode).f.override;
    var metadata = function (row) { return row === 2 ? { columns: { effort: { formatter: overrideFormatter } } } : null; };
    var source, dataView, groupMeta;
    if (kind === 'array') {
      source = items;
      source.getItemMetadata = metadata;
    } else {
      groupMeta = new Slick.Data.GroupItemMetadataProvider();
      dataView = new Slick.Data.DataView({ groupItemMetadataProvider: groupMeta });
      dataView.setItems(items);
      source = dataView;
    }
    var options = Object.assign({
      enableCellNavigation: true, editable: true, enableAddRow: kind === 'array', autoEdit: false,
      enableAsyncPostRender: true, asyncPostRenderDelay: 0
    }, mode === 'dp-default' ? { defaultFormatterApi: 'dp' } : {}, extraOptions || {});
    var grid = new Slick.Grid(host, source, columns, options);
    if (dataView) {
      grid.registerPlugin(groupMeta);
      dataView.onRowCountChanged.subscribe(function () { grid.updateRowCount(); grid.render(); });
      dataView.onRowsChanged.subscribe(function (e, args) { grid.invalidateRows(args.rows); grid.render(); });
      dataView.setGrouping({ getter: 'team', formatter: function (g) { return 'Team ' + g.value; } });
    }
    grid.render();
    return { grid: grid, items: items, host: host, dataView: dataView };
  }

  function snapshot(ctx) {
    var g = ctx.grid, out = [];
    var rows = g.getDataLength() + (g.getOptions().enableAddRow ? 1 : 0);
    for (var r = 0; r < rows; r++) {
      var cells = [];
      for (var c = 0; c < g.getColumns().length; c++) {
        var node = g.getCellNode(r, c);
        cells.push(node ? node.innerHTML : '<none>');
      }
      out.push(r + ': ' + cells.join(' | '));
    }
    return out;
  }

  function editTitle(ctx, row, value) {
    ctx.grid.setActiveCell(row, 0);
    ctx.grid.editActiveCell();
    ctx.host.querySelector('input.editor-text').value = value;
    return ctx.grid.getEditorLock().commitCurrentEdit();
  }

  function waitForPostRender() { return new Promise(function (resolve) { setTimeout(resolve, 150); }); }

  async function captureWarnings(kind, mode, extraOptions, afterRender) {
    var original = console.warn, messages = [], ctx;
    console.warn = function (text) { if (String(text).indexOf('[SlickGrid deprecation]') === 0) { messages.push(String(text)); } else { original.apply(console, arguments); } };
    try {
      ctx = makeGrid(kind, mode, extraOptions);
      if (afterRender) { afterRender(ctx); }
      await waitForPostRender();
    } finally {
      console.warn = original;
      if (ctx) { ctx.grid.destroy(); ctx.host.remove(); }
    }
    return messages;
  }

  window.runChecks = async function runChecks() {
    var out = [], pass = true;
    function check(label, ok, detail) {
      pass = pass && ok;
      out.push((ok ? 'PASS ' : 'FAIL ') + label + (detail !== undefined ? ' [' + detail + ']' : ''));
    }
    function firstDiff(a, b) {
      for (var i = 0; i < Math.max(a.length, b.length); i++) { if (a[i] !== b[i]) { return (a[i] || '<missing>') + '  vs  ' + (b[i] || '<missing>'); } }
      return undefined;
    }

    var modes = ['item', 'dp-flagged', 'dp-default'];
    for (var k = 0; k < 2; k++) {
      var kind = ['array', 'dataview'][k];
      var ctxs = modes.map(function (mode) { return makeGrid(kind, mode); });
      await waitForPostRender();
      var base = snapshot(ctxs[0]);

      check(kind + ': item formatters render', base[1].indexOf('<b>Task') >= 0 && base.join().indexOf('post:Task') >= 0, base[1]);
      if (kind === 'array') {
        check(kind + ': metadata override and add-new row rendered', base[2].indexOf('meta:Task 2') >= 0 && base[ROWS].indexOf('add') >= 0, base[2] + ' / ' + base[ROWS]);
      } else {
        check(kind + ': group rows rendered', base.join().indexOf('Team A') >= 0, base[0]);
      }
      for (var m = 1; m < modes.length; m++) {
        var snap = snapshot(ctxs[m]);
        check(kind + ': ' + modes[m] + ' renders the same as item', firstDiff(base, snap) === undefined, firstDiff(base, snap));
      }

      // edit (re-render of the active cell), item mutation + updateRow / updateCell
      var editRow = kind === 'array' ? 1 : 2;
      ctxs.forEach(function (ctx) {
        editTitle(ctx, editRow, 'Edited');
        var item = ctx.grid.getDataItem(editRow + 2);
        item.effort = 999; item.done = true;
        ctx.grid.updateRow(editRow + 2);
        var item2 = ctx.grid.getDataItem(editRow + 3);
        item2.title = 'Cell updated';
        ctx.grid.updateCell(editRow + 3, 0);
      });
      await waitForPostRender();
      var afterBase = snapshot(ctxs[0]);
      check(kind + ': edits applied', afterBase[editRow].indexOf('<b>Edited</b>') >= 0 && afterBase[editRow + 2].indexOf('<i>999</i>') >= 0 && afterBase[editRow + 3].indexOf('Cell updated') >= 0, afterBase[editRow] + ' / ' + afterBase[editRow + 2]);
      for (var n = 1; n < modes.length; n++) {
        var after = snapshot(ctxs[n]);
        check(kind + ': ' + modes[n] + ' matches item after edits and updates', firstDiff(afterBase, after) === undefined, firstDiff(afterBase, after));
      }
      ctxs.forEach(function (ctx) { ctx.grid.destroy(); ctx.host.remove(); });
    }

    // deprecation logging
    var silent = await captureWarnings('array', 'item');
    check('deprecations: silent by default', silent.length === 0, silent.length);

    var itemLogs = await captureWarnings('array', 'item', { logDeprecatedMethods: true }, function (c) { c.grid.invalidate(); });
    var formatterLogs = itemLogs.filter(function (t) { return t.indexOf('formatter ') >= 0 && t.indexOf('asyncPostRender') < 0; });
    var perColumn = {};
    formatterLogs.forEach(function (t) { var m = /for column '([^']+)'/.exec(t); perColumn[m ? m[1] : '?'] = (perColumn[m ? m[1] : '?'] || 0) + 1; });
    check('deprecations: one message per item-convention formatter column (title, effort, action, metadata override)',
      perColumn.title === 1 && perColumn.effort === 2 && perColumn.action === 1 && Object.keys(perColumn).length === 3, JSON.stringify(perColumn));
    check('deprecations: messages name the formatter and the fix', formatterLogs.some(function (t) { return t.indexOf('formatter titleItem') >= 0 && t.indexOf('Slick.markDPFormatter(titleItem)') >= 0 && t.indexOf('(row, cell, value, columnDef, grid, dataProvider, hasRow)') >= 0; }), formatterLogs[0]);
    check('deprecations: unflagged asyncPostRender logged once', itemLogs.filter(function (t) { return t.indexOf('asyncPostRender itemPostRender') >= 0; }).length === 1);
    check('deprecations: built-in formatters and the default formatter log nothing', itemLogs.every(function (t) { return t.indexOf("column 'pct'") < 0 && t.indexOf("column 'plain'") < 0; }));

    var flaggedLogs = await captureWarnings('dataview', 'dp-flagged', { logDeprecatedMethods: true });
    check('deprecations: flagged DataProvider formatters (and group formatters) log nothing', flaggedLogs.length === 0, flaggedLogs.join(' || '));

    var defaultLogs = await captureWarnings('array', 'dp-default', { logDeprecatedMethods: true });
    check('deprecations: unflagged formatters running by the dp default are told to add the flag',
      defaultLogs.length > 0 && defaultLogs.every(function (t) { return t.indexOf("only because the grid sets defaultFormatterApi: 'dp'") >= 0; }), defaultLogs[0]);

    out.push(pass ? 'ALL CHECKS PASSED' : 'SOME CHECKS FAILED');
    document.getElementById('checkResults').textContent = out.join('\\n');
    return { pass: pass, out: out };
  };
</script>
</body>
</html>`;

describe('Quirk - formatter dual dispatch', { retries: 1 }, () => {
  it('renders identically with item formatters, flagged DataProvider formatters and the dp default, and logs deprecations only when asked', () => {
    cy.intercept('GET', '/quirk-formatter-dual-dispatch-harness.html', {
      statusCode: 200,
      headers: { 'content-type': 'text/html' },
      body: harnessHtml,
    });
    cy.visit(`${Cypress.config('baseUrl')}/quirk-formatter-dual-dispatch-harness.html`);
    cy.window().its('runChecks').should('exist');

    cy.window().then({ timeout: 20000 }, async (win: any) => {
      const result = await win.runChecks();
      const failures = result.out.filter((line: string) => line.startsWith('FAIL'));
      expect(failures, result.out.join('\n')).to.have.length(0);
    });
    cy.get('#checkResults').should('contain', 'ALL CHECKS PASSED');
  });
});
