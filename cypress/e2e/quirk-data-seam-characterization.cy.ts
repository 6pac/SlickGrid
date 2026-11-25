/**
 * Characterization of the grid's data seam, captured before the DataProvider reroute.
 *
 * Runs the same checks against three sources - a plain array, a Slick.Data.DataView and a
 * hand-rolled CustomDataView with no id property - and pins down what the grid does today:
 *
 * - data accessors: getData, getDataLength, getDataItem (identity), getCellValue
 * - render: formatter arguments (row, cell, value, columnDef, dataContext, grid) and output
 * - metadata: per-row cssClasses, per-column formatter override, per-row height
 * - edit: editor loadValue(item)/applyValue(item, state), onCellChange payload (plus `provider` since Phase 2, and
 *   `serializedValue`/`prevSerializedValue` since Phase 4), item mutation; the tracing editor declares the item convention
 *   (`usesDataProvider = false`), since the built-in editors it extends use the DataProvider convention since Phase 4
 * - add-new-row: applyValue on a fresh {} item, onAddNewRow payload
 * - row identity: getRowIdentity and docking row-reference resolution (id vs index fallback)
 * - aria-rowcount after render
 */

const harnessHtml = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <title>Harness: data seam characterization</title>
  <link rel="stylesheet" href="/dist/styles/css/slick-alpine-theme.css"/>
  <style> .grid { width: 500px; height: 220px; } .meta-row { font-weight: bold; } </style>
</head>
<body>
<div id="grids"></div>
<div id="checkResults" style="white-space:pre; font-family:monospace;"></div>
<script src="/dist/browser/slick.core.js"></script>
<script src="/dist/browser/slick.interactions.js"></script>
<script src="/dist/browser/slick.grid.js"></script>
<script src="/dist/browser/slick.dataview.js"></script>
<script src="/dist/browser/slick.editors.js"></script>
<script>
  var ROWS = 30;

  function makeItems(withIds) {
    var items = [];
    for (var i = 0; i < ROWS; i++) {
      var item = { title: 'Task ' + i, effort: i * 10 };
      if (withIds) { item.id = 'r' + i; }
      items.push(item);
    }
    return items;
  }

  // row 2 gets a css class and a per-column formatter override; row 3 a custom height
  function metadataFor(row) {
    if (row === 2) {
      return { cssClasses: 'meta-row', columns: { effort: { formatter: function (r, c, v) { return 'override:' + v; } } } };
    }
    if (row === 3) { return { height: 60 }; }
    return null;
  }

  function makeSource(kind) {
    if (kind === 'array') {
      return { source: makeItems(true), items: null };
    }
    if (kind === 'dataview') {
      var dv = new Slick.Data.DataView();
      dv.setItems(makeItems(true));
      var baseMeta = dv.getItemMetadata.bind(dv);
      dv.getItemMetadata = function (row) { return metadataFor(row) || baseMeta(row); };
      return { source: dv, items: dv.getItems() };
    }
    // custom view: no ids, items addressed purely by index
    var items = makeItems(false);
    return {
      source: {
        getLength: function () { return items.length; },
        getItem: function (i) { return items[i]; },
        getItemMetadata: function (row) { return metadataFor(row); }
      },
      items: items
    };
  }

  function makeGrid(kind) {
    var host = document.createElement('div');
    host.className = 'grid';
    host.id = 'grid-' + kind;
    document.getElementById('grids').appendChild(host);

    var made = makeSource(kind);
    var source = made.source;
    var items = made.items || source;
    var log = { formatterCalls: [], loadValueArgs: [], applyValueArgs: [], cellChange: [], addNewRow: [] };

    class TracingEditor extends Slick.Editors.Text {
      static usesDataProvider = false;
      loadValue(item) { log.loadValueArgs.push({ argCount: arguments.length, item: item }); return super.loadValue.apply(this, arguments); }
      applyValue(item, state) { log.applyValueArgs.push({ argCount: arguments.length, item: item, state: state }); return super.applyValue.apply(this, arguments); }
    }

    var columns = [
      { id: 'title', name: 'Title', field: 'title', width: 200, editor: TracingEditor,
        formatter: function (row, cell, value, columnDef, dataContext, grid) {
          log.formatterCalls.push({ argCount: arguments.length, row: row, cell: cell, value: value, columnDef: columnDef, dataContext: dataContext, grid: grid });
          return 'fmt:' + value;
        } },
      { id: 'effort', name: 'Effort', field: 'effort', width: 120 }
    ];

    var grid = new Slick.Grid(host, source, columns, {
      enableCellNavigation: true,
      editable: true,
      enableAddRow: true,
      autoEdit: false,
      enableVariableRowHeight: true,
      rowHeight: 25
    });
    grid.onCellChange.subscribe(function (e, args) { log.cellChange.push(args); });
    grid.onAddNewRow.subscribe(function (e, args) { log.addNewRow.push(args); });
    grid.render();
    return { kind: kind, grid: grid, source: source, items: items, columns: columns, log: log, host: host };
  }

  function cellText(ctx, row, cell) {
    var node = ctx.grid.getCellNode(row, cell);
    return node ? node.textContent : null;
  }

  function editCell(ctx, row, newValue) {
    ctx.grid.setActiveCell(row, 0);
    ctx.grid.editActiveCell();
    var input = ctx.host.querySelector('input.editor-text');
    input.value = newValue;
    return ctx.grid.getEditorLock().commitCurrentEdit();
  }

  window.runChecks = function runChecks() {
    var out = [], pass = true;
    function check(label, ok, detail) {
      pass = pass && ok;
      out.push((ok ? 'PASS ' : 'FAIL ') + label + (detail !== undefined ? ' [' + detail + ']' : ''));
    }

    ['array', 'dataview', 'custom'].forEach(function (kind) {
      var ctx = makeGrid(kind), g = ctx.grid, p = kind + ': ';
      var isArray = kind === 'array', hasIds = kind !== 'custom';

      // accessors
      check(p + 'getData returns the source object', g.getData() === ctx.source);
      check(p + 'getDataLength is the row count', g.getDataLength() === ROWS, g.getDataLength());
      check(p + 'getDataItem returns the live item', g.getDataItem(5) === ctx.items[5]);
      check(p + 'getDataItem past the end is undefined', g.getDataItem(ROWS) === undefined);
      check(p + 'getCellValue reads the field', g.getCellValue(4, 'effort') === 40, g.getCellValue(4, 'effort'));

      // render + formatter contract
      check(p + 'formatter output rendered', cellText(ctx, 1, 0) === 'fmt:Task 1', cellText(ctx, 1, 0));
      var call = ctx.log.formatterCalls.filter(function (c) { return c.row === 1; })[0];
      check(p + 'formatter called with 6 args', !!call && call.argCount === 6, call && call.argCount);
      check(p + 'formatter (row, cell, value)', !!call && call.cell === 0 && call.value === 'Task 1');
      check(p + 'formatter columnDef is the column', !!call && call.columnDef.id === 'title');
      check(p + 'formatter dataContext is the live item', !!call && call.dataContext === ctx.items[1]);
      check(p + 'formatter 6th arg is the grid', !!call && call.grid === g);
      check(p + 'column without formatter renders the raw value', cellText(ctx, 1, 1) === '10', cellText(ctx, 1, 1));

      // metadata (a plain array has no getItemMetadata, so it gets none)
      if (isArray) {
        check(p + 'no metadata for a plain array', g.getItemMetadaWhenExists(2) === null && cellText(ctx, 2, 1) === '20', cellText(ctx, 2, 1));
      } else {
        var rowNode = g.getCellNode(2, 0) && g.getCellNode(2, 0).parentElement;
        check(p + 'metadata cssClasses applied to the row', !!rowNode && rowNode.classList.contains('meta-row'));
        check(p + 'metadata column formatter overrides', cellText(ctx, 2, 1) === 'override:20', cellText(ctx, 2, 1));
        check(p + 'getItemMetadaWhenExists returns source metadata', (g.getItemMetadaWhenExists(3) || {}).height === 60);
        var h3 = g.getCellNode(3, 0) && g.getCellNode(3, 0).parentElement.offsetHeight;
        var h4 = g.getCellNode(4, 0) && g.getCellNode(4, 0).parentElement.offsetHeight;
        check(p + 'metadata height gives a taller row (default rowHeightProvider)', h3 > h4, h3 + ' vs ' + h4);
      }

      // a11y
      var ariaCount = ctx.host.getAttribute('aria-rowcount');
      // 30 data rows + the add-new row + the header row
      check(p + 'aria-rowcount after render', ariaCount === String(ROWS + 2), ariaCount);

      // row identity
      check(p + 'getRowIdentity', g.getRowIdentity(6) === (hasIds ? 'r6' : 6), g.getRowIdentity(6));
      check(p + 'docking resolves a view-index reference', g.resolveDockingRowIndex(7) === 7);
      var byId = g.resolveDockingRowIndex({ id: 'r8' });
      check(p + 'docking resolves an { id } reference', byId === (hasIds ? 8 : undefined), byId);

      // edit
      ctx.log.loadValueArgs.length = 0; ctx.log.applyValueArgs.length = 0;
      var committed = editCell(ctx, 1, 'Edited 1');
      check(p + 'edit commits', committed === true);
      var lv = ctx.log.loadValueArgs[0], av = ctx.log.applyValueArgs[0];
      check(p + 'editor loadValue(item) with the live item', !!lv && lv.argCount === 1 && lv.item === ctx.items[1]);
      check(p + 'editor applyValue(item, state)', !!av && av.argCount === 2 && av.item === ctx.items[1] && av.state === 'Edited 1');
      check(p + 'edit mutates the item in place', ctx.items[1].title === 'Edited 1', ctx.items[1].title);
      check(p + 'edited cell re-rendered', cellText(ctx, 1, 0) === 'fmt:Edited 1', cellText(ctx, 1, 0));
      var cc = ctx.log.cellChange[0];
      check(p + 'onCellChange row/cell/item/column/grid', !!cc && cc.row === 1 && cc.cell === 0 && cc.item === ctx.items[1] && cc.column.id === 'title' && cc.grid === g);
      check(p + 'onCellChange payload keys', !!cc && Object.keys(cc).sort().join(',') === 'cell,column,command,grid,item,prevSerializedValue,provider,row,serializedValue' && cc.provider === g.getDataProvider(), cc && Object.keys(cc).sort().join(','));

      // add-new-row
      ctx.log.applyValueArgs.length = 0;
      g.setActiveCell(ROWS, 0);
      g.editActiveCell();
      var input = ctx.host.querySelector('input.editor-text');
      input.value = 'Brand new';
      g.getEditorLock().commitCurrentEdit();
      var an = ctx.log.addNewRow[0], nav = ctx.log.applyValueArgs[0];
      check(p + 'add-new applyValue on a fresh item', !!nav && nav.argCount === 2 && ctx.items.indexOf(nav.item) < 0 && nav.state === 'Brand new');
      check(p + 'onAddNewRow fired with item and column', !!an && an.item === nav.item && an.item.title === 'Brand new' && an.column.id === 'title');
      check(p + 'new item is a plain object with only the edited field', !!an && Object.keys(an.item).join(',') === 'title', an && Object.keys(an.item).join(','));
      check(p + 'grid does not add the row itself', g.getDataLength() === ROWS, g.getDataLength());
      check(p + 'onAddNewRow payload keys', !!an && Object.keys(an).sort().join(',') === 'column,grid,item,provider' && an.provider === g.getDataProvider(), an && Object.keys(an).sort().join(','));

      g.destroy();
    });

    out.push(pass ? 'ALL CHECKS PASSED' : 'SOME CHECKS FAILED');
    document.getElementById('checkResults').textContent = out.join('\\n');
    return { pass: pass, out: out };
  };
</script>
</body>
</html>`;

describe('Quirk - data seam characterization', { retries: 1 }, () => {
  it('should keep the current data accessor, render, metadata, edit, add-new and row identity behaviour', () => {
    cy.intercept('GET', '/quirk-data-seam-characterization-harness.html', {
      statusCode: 200,
      headers: { 'content-type': 'text/html' },
      body: harnessHtml,
    });
    cy.visit(`${Cypress.config('baseUrl')}/quirk-data-seam-characterization-harness.html`);
    cy.window().its('runChecks').should('exist');

    cy.window().then((win: any) => {
      const result = win.runChecks();
      const failures = result.out.filter((line: string) => line.startsWith('FAIL'));
      expect(failures, result.out.join('\n')).to.have.length(0);
    });
    cy.get('#checkResults').should('contain', 'ALL CHECKS PASSED');
  });
});
