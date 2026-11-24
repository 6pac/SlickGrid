/**
 * The grid bound to an index-addressed, index-keyed data provider (FlexTable-like): rows are value
 * arrays, so columns are only reachable by `viewColIndex`; the view is a `rowIndexMap` over the
 * stored rows; and row keys are store indexes (`Slick.RowIndexMapKeys`).
 *
 * - renders values through the provider, resolving each column's `viewColIndex`
 * - scrolls, and sorts and filters through a provider refresh
 * - shows loading rows for `rowIsLoaded() === false`
 * - keeps a `{ key }`-pinned row on the same data row through sort and filter
 * - passes the provider to `allowEditFn` and `onBeforeEditCell`, and to `setSourceObject()` from `setData()`
 * - also accepts the provider as the grid's `data`, with no `options.dataProvider`
 */

const harnessHtml = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <title>Harness: index-keyed data provider</title>
  <link rel="stylesheet" href="/dist/styles/css/slick-alpine-theme.css"/>
  <style> .grid { width: 500px; height: 250px; } </style>
</head>
<body>
<div id="grids"></div>
<div id="checkResults" style="white-space:pre; font-family:monospace;"></div>
<script src="/dist/browser/slick.core.js"></script>
<script src="/dist/browser/slick.interactions.js"></script>
<script src="/dist/browser/slick.grid.js"></script>
<script src="/dist/browser/slick.editors.js"></script>
<script>
  var COL_NAMES = ['name', 'size', 'group'];
  var ROWS = 200;

  function makeStore(count) {
    var store = [];
    for (var i = 0; i < count; i++) { store.push(['row ' + i, (i * 37) % 101, i % 3 === 0 ? 'A' : 'B']); }
    return store;
  }

  function FlexLikeProvider(store) {
    var self = this;
    this.dataProviderType = 'Test.FlexLike';
    this.store = store;
    this.rowIndexMap = store.map(function (_, i) { return i; });
    this.version = 0;
    this.unloaded = {};
    this.keys = new Slick.RowIndexMapKeys(function () { return self.rowIndexMap; }, function () { return self.version; });
    this.rowKeyType = 'index';
    this.colIndexFromName = function (name) { var i = COL_NAMES.indexOf(name); return i < 0 ? undefined : i; };
  }
  FlexLikeProvider.prototype = {
    setSourceObject: function (store) { this.store = store; this.rowIndexMap = store.map(function (_, i) { return i; }); this.version++; },
    getSourceObject: function () { return this.store; },
    rowCount: function () { return this.rowIndexMap.length; },
    rowIsLoaded: function (row) { return row >= 0 && row < this.rowIndexMap.length && !this.unloaded[this.rowIndexMap[row]]; },
    rowMetadata: function () { return null; },
    rowData: function (row) {
      if (!this.rowIsLoaded(row)) { return undefined; }
      var values = this.store[this.rowIndexMap[row]], dict = {};
      COL_NAMES.forEach(function (name, i) { dict[name] = values[i]; });
      return dict;
    },
    getValueByColObject: function (row, column) { return this.store[this.rowIndexMap[row]][column.viewColIndex]; },
    getValueByColName: function (row, name) { return this.store[this.rowIndexMap[row]][COL_NAMES.indexOf(name)]; },
    rowKey: function (row) { return this.keys.rowKey(row); },
    rowIndexFromKey: function (key) { return this.keys.rowIndexFromKey(key); },
    keyVersion: function () { return this.keys.keyVersion(); },
    sortBy: function (colIndex, asc) {
      var store = this.store;
      this.rowIndexMap.sort(function (a, b) { var d = store[a][colIndex] < store[b][colIndex] ? -1 : store[a][colIndex] > store[b][colIndex] ? 1 : a - b; return asc ? d : -d; });
      this.version++;
    },
    filterBy: function (fn) {
      var store = this.store;
      this.rowIndexMap = store.map(function (_, i) { return i; }).filter(function (i) { return fn(store[i]); });
      this.version++;
    }
  };

  var columns = [
    { id: 'name', name: 'Name', field: 'name', width: 160, editor: Slick.Editors.Text },
    { id: 'size', name: 'Size', field: 'size', width: 100, editor: Slick.Editors.Text,
      formatter: function (row, cell, value) { return 'size:' + value; } },
    { id: 'group', name: 'Group', field: 'group', width: 100, editor: Slick.Editors.Text }
  ];

  function makeGrid(id, provider, options) {
    var host = document.createElement('div');
    host.className = 'grid';
    host.id = id;
    document.getElementById('grids').appendChild(host);
    var grid = new Slick.Grid(host, provider, columns.map(function (c) { return Object.assign({}, c); }), Object.assign({
      enableCellNavigation: true,
      editable: true,
      autoEdit: false,
      rowHeight: 25
    }, options));
    grid.render();
    return { grid: grid, host: host };
  }

  function text(grid, row, cell) {
    var node = grid.getCellNode(row, cell);
    return node ? node.textContent : null;
  }

  function pinnedTopIndexes(grid) {
    grid.render();
    return grid.rowDockingLayout.top.map(function (entry) { return entry.index; });
  }

  window.runChecks = function runChecks() {
    var out = [], pass = true;
    function check(label, ok, detail) {
      pass = pass && ok;
      out.push((ok ? 'PASS ' : 'FAIL ') + label + (detail !== undefined ? ' [' + detail + ']' : ''));
    }

    var provider = new FlexLikeProvider(makeStore(ROWS));
    var allowEditCalls = [], beforeEditArgs = [];
    var made = makeGrid('grid-external', provider, {
      dataProvider: provider,
      pinning: { rows: { top: [{ key: 7 }] } },
      allowEditFn: function (row, cell, grid, dataProvider) {
        allowEditCalls.push({ row: row, cell: cell, grid: grid, dataProvider: dataProvider });
        return cell !== 2;
      }
    });
    var g = made.grid;
    g.onBeforeEditCell.subscribe(function (e, args) { beforeEditArgs.push(args); });

    // provider + columns
    check('getDataProvider returns options.dataProvider', g.getDataProvider() === provider);
    check('getDataLength is the provider rowCount', g.getDataLength() === ROWS, g.getDataLength());
    check('viewColIndex resolved for every column', g.getColumns().map(function (c) { return c.viewColIndex; }).join(',') === '0,1,2',
      g.getColumns().map(function (c) { return c.viewColIndex; }).join(','));
    check('aria-rowcount from the provider', made.host.getAttribute('aria-rowcount') === String(ROWS + 1), made.host.getAttribute('aria-rowcount'));

    // render through the provider
    check('plain column rendered from the store by viewColIndex', text(g, 1, 0) === 'row 1', text(g, 1, 0));
    check('formatter column gets the provider value', text(g, 1, 1) === 'size:37', text(g, 1, 1));
    check('getCellValue reads through the provider', g.getCellValue(2, 'group') === 'B', g.getCellValue(2, 'group'));

    // viewColIndex follows a column reorder
    var reordered = g.getColumns().slice().reverse();
    g.setColumns(reordered);
    g.render();
    check('viewColIndex follows reordered columns', g.getColumns().map(function (c) { return c.viewColIndex; }).join(',') === '2,1,0');
    check('reordered first cell shows the group value', text(g, 1, 0) === 'B', text(g, 1, 0));
    g.setColumns(reordered.slice().reverse());
    g.render();

    // pinned by key
    check('{ key } pins the keyed row', pinnedTopIndexes(g).join(',') === '7', pinnedTopIndexes(g).join(','));
    provider.sortBy(1, true);
    g.invalidate();
    var keyRow = provider.rowIndexFromKey(7);
    check('after sort the pin follows key 7 to its new view row', pinnedTopIndexes(g).join(',') === String(keyRow) && keyRow !== 7, pinnedTopIndexes(g).join(',') + ' vs ' + keyRow);
    check('the pinned view row still shows store row 7', text(g, keyRow, 0) === 'row 7', text(g, keyRow, 0));
    provider.filterBy(function (values) { return values[2] === 'B'; });
    g.invalidate();
    keyRow = provider.rowIndexFromKey(7);
    check('after filter the pin still follows key 7', pinnedTopIndexes(g).join(',') === String(keyRow), pinnedTopIndexes(g).join(',') + ' vs ' + keyRow);
    check('and still shows store row 7', text(g, keyRow, 0) === 'row 7', text(g, keyRow, 0));
    provider.filterBy(function (values) { return values[2] === 'A'; });
    g.invalidate();
    check('a filtered-out key unpins', pinnedTopIndexes(g).length === 0, pinnedTopIndexes(g).join(','));
    provider.filterBy(function () { return true; });
    g.invalidate();
    check('clearing the filter re-pins key 7', pinnedTopIndexes(g).join(',') === String(provider.rowIndexFromKey(7)), pinnedTopIndexes(g).join(','));
    provider.sortBy(0, false);
    g.refreshRowDockingLayout(g.scrollTop);
    keyRow = provider.rowIndexFromKey(7);
    check('a new keyVersion re-resolves the pin on the next docking refresh, without an invalidate',
      g.rowDockingLayout.top.map(function (entry) { return entry.index; }).join(',') === String(keyRow),
      g.rowDockingLayout.top.map(function (entry) { return entry.index; }).join(',') + ' vs ' + keyRow);
    provider.sortBy(0, true);
    provider.rowIndexMap.sort(function (a, b) { return a - b; });
    g.invalidate();

    // scroll
    g.scrollRowToTop(150);
    g.render();
    check('scrolled rows render from the provider', text(g, 150, 0) === 'row 150', text(g, 150, 0));
    g.scrollRowToTop(0);
    g.render();

    // loading rows
    provider.unloaded[3] = true;
    g.invalidateRows([3]);
    g.render();
    var rowNode = g.getCellNode(3, 0) && g.getCellNode(3, 0).closest('.slick-row');
    check('rowIsLoaded() === false renders a loading row', !!rowNode && rowNode.classList.contains('loading'));
    check('a loading row renders no values', text(g, 3, 0) === '', text(g, 3, 0));
    g.setActiveCell(3, 0);
    g.editActiveCell();
    check('a loading row is not editable', !g.getCellEditor());
    delete provider.unloaded[3];
    g.invalidateRows([3]);
    g.render();

    // edit gate + event args
    g.setActiveCell(4, 2);
    g.editActiveCell();
    check('allowEditFn can make a cell read-only', !g.getCellEditor());
    var call = allowEditCalls[allowEditCalls.length - 1];
    check('allowEditFn gets (row, cell, grid, dataProvider)', !!call && call.row === 4 && call.cell === 2 && call.grid === g && call.dataProvider === provider);
    g.setActiveCell(4, 0);
    g.editActiveCell();
    check('allowEditFn allows other cells', !!g.getCellEditor());
    var be = beforeEditArgs[beforeEditArgs.length - 1];
    check('onBeforeEditCell carries the provider', !!be && be.provider === provider);
    g.getEditorLock().cancelCurrentEdit();

    // setData goes to the external provider
    var nextStore = makeStore(5);
    g.setData(nextStore);
    g.render();
    check('setData hands the new source to setSourceObject', provider.getSourceObject() === nextStore && g.getDataProvider() === provider);
    check('and the grid renders it', g.getDataLength() === 5 && text(g, 4, 0) === 'row 4', g.getDataLength() + ' / ' + text(g, 4, 0));
    g.destroy();

    // the provider passed as data, no options.dataProvider
    var asData = new FlexLikeProvider(makeStore(20));
    var g2 = makeGrid('grid-as-data', asData, {}).grid;
    check('a provider passed as data is used as-is', g2.getDataProvider() === asData && g2.getData() === asData);
    check('and renders through the provider', text(g2, 5, 1) === 'size:' + ((5 * 37) % 101), text(g2, 5, 1));
    g2.destroy();

    out.push(pass ? 'ALL CHECKS PASSED' : 'SOME CHECKS FAILED');
    document.getElementById('checkResults').textContent = out.join('\\n');
    return { pass: pass, out: out };
  };
</script>
</body>
</html>`;

describe('Quirk - index-keyed data provider', { retries: 1 }, () => {
  it('should render, scroll, sort, filter, pin by key, gate edits and take new data through an index-keyed provider', () => {
    cy.intercept('GET', '/quirk-data-provider-index-keyed-harness.html', {
      statusCode: 200,
      headers: { 'content-type': 'text/html' },
      body: harnessHtml,
    });
    cy.visit(`${Cypress.config('baseUrl')}/quirk-data-provider-index-keyed-harness.html`);
    cy.window().its('runChecks').should('exist');

    cy.window().then((win: any) => {
      const result = win.runChecks();
      const failures = result.out.filter((line: string) => line.startsWith('FAIL'));
      expect(failures, result.out.join('\n')).to.have.length(0);
    });
    cy.get('#checkResults').should('contain', 'ALL CHECKS PASSED');
  });
});
