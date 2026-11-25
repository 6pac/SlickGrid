/**
 * Editor dual dispatch (DataProvider Phase 4).
 *
 * (a) DataProvider-convention editors on an index-keyed, FlexTable-like provider (rows are value arrays, the
 *     view is a reversed rowIndexMap, rowData() is a fresh copy): the built-in editors (flagged) and a legacy
 *     bf-style editor (unflagged, run by defaultEditorApi: 'dp', writing through grid.getDataProvider()) edit the
 *     store, and the add-new row is committed through onAutoAddNewRow / onAfterAutoAddNewRow, also by keyboard.
 * (b) An unflagged item-convention editor on a plain array still works, and with logDeprecatedMethods on logs
 *     one upgrade message per column, while flagged and built-in editors log nothing.
 * (c) The composite editor with DataProvider-convention editors: edit and create on a plain array, and edit on
 *     the index-keyed provider.
 */

const harnessHtml = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <title>Harness: editor dual dispatch</title>
  <link rel="stylesheet" href="/dist/styles/css/slick-alpine-theme.css"/>
  <style> .grid { width: 700px; height: 300px; } </style>
</head>
<body>
<div id="grids"></div>
<div id="modal"></div>
<div id="checkResults" style="white-space:pre; font-family:monospace;"></div>
<script src="/dist/browser/slick.core.js"></script>
<script src="/dist/browser/slick.interactions.js"></script>
<script src="/dist/browser/slick.grid.js"></script>
<script src="/dist/browser/slick.formatters.js"></script>
<script src="/dist/browser/slick.editors.js"></script>
<script src="/dist/browser/slick.compositeeditor.js"></script>
<script>
  var COL_NAMES = ['title', 'effort', 'done', 'code'];

  function makeStore(count) {
    var store = [];
    for (var i = 0; i < count; i++) { store.push(['Task ' + i, i * 5, i % 2 === 0, 'c' + i]); }
    return store;
  }

  // FlexTable-like: value arrays, a reversed rowIndexMap view, store indexes as row keys, rowData() a copy
  function FlexLikeProvider(store) {
    var self = this;
    this.dataProviderType = 'Test.FlexLike';
    this.store = store;
    this.rowIndexMap = store.map(function (_, i) { return store.length - 1 - i; });
    this.version = 0;
    this.keys = new Slick.RowIndexMapKeys(function () { return self.rowIndexMap; }, function () { return self.version; });
    this.rowKeyType = 'index';
    this.colIndexFromName = function (name) { var i = COL_NAMES.indexOf(name); return i < 0 ? undefined : i; };
  }
  FlexLikeProvider.prototype = {
    setSourceObject: function (store) { this.store = store; },
    getSourceObject: function () { return this.store; },
    rowCount: function () { return this.rowIndexMap.length; },
    rowIsLoaded: function (row) { return row >= 0 && row < this.rowIndexMap.length; },
    rowMetadata: function () { return null; },
    rowData: function (row) {
      if (!this.rowIsLoaded(row)) { return undefined; }
      var values = this.store[this.rowIndexMap[row]], dict = {};
      COL_NAMES.forEach(function (name, i) { dict[name] = values[i]; });
      return dict;
    },
    rowDataAsDict: function (row) { return this.rowData(row); },
    storeRow: function (row) { var i = this.rowIndexMap[row]; return i === undefined ? undefined : this.store[i]; },
    getValueByColName: function (row, name) { var values = this.storeRow(row); return values ? values[COL_NAMES.indexOf(name)] : undefined; },
    setValueByColName: function (row, name, value) { this.storeRow(row)[COL_NAMES.indexOf(name)] = value; },
    getValueByColObject: function (row, column) { var values = this.storeRow(row); return values ? values[column.viewColIndex] : undefined; },
    setValueByColObject: function (row, column, value) { this.storeRow(row)[column.viewColIndex] = value; },
    newRow: function () { return {}; },
    rowAdd: function (row) {
      this.store.push(COL_NAMES.map(function (name) { return row[name]; }));
      this.rowIndexMap.push(this.store.length - 1);
      this.version++;
      return this.rowIndexMap.length - 1;
    },
    rowKey: function (row) { return this.keys.rowKey(row); },
    rowIndexFromKey: function (key) { return this.keys.rowIndexFromKey(key); },
    keyVersion: function () { return this.keys.keyVersion(); }
  };

  // an old-fork (bf) editor: unflagged, loadValue() / applyValue(state) through grid.getDataProvider() at args.rowIndex
  function LegacyUpperEditor(args) {
    var input, defaultValue;
    this.init = function () { input = document.createElement('input'); input.className = 'legacy-editor'; args.container.appendChild(input); };
    this.destroy = function () { input.remove(); };
    this.focus = function () { input.focus(); };
    this.loadValue = function () {
      defaultValue = args.grid.getDataProvider().getValueByColName(args.rowIndex, args.column.field);
      input.value = defaultValue == null ? '' : defaultValue;
    };
    this.serializeValue = function () { return input.value.toUpperCase(); };
    this.applyValue = function (state) { args.grid.getDataProvider().setValueByColName(args.rowIndex, args.column.field, state); };
    this.isValueChanged = function () { return input.value !== (defaultValue == null ? '' : String(defaultValue)); };
    this.validate = function () { return { valid: true, msg: null }; };
    this.init();
  }

  // a modern third-party editor: unflagged, item convention
  function ItemSuffixEditor(args) {
    var input, defaultValue;
    this.init = function () { input = document.createElement('input'); input.className = 'item-editor'; args.container.appendChild(input); };
    this.destroy = function () { input.remove(); };
    this.focus = function () { input.focus(); };
    this.loadValue = function (item) { defaultValue = item[args.column.field]; input.value = defaultValue == null ? '' : defaultValue; };
    this.serializeValue = function () { return input.value + '!'; };
    this.applyValue = function (item, state) { item[args.column.field] = state; };
    this.isValueChanged = function () { return input.value !== (defaultValue == null ? '' : String(defaultValue)); };
    this.validate = function () { return { valid: true, msg: null }; };
    this.init();
  }

  // a DataProvider-native custom editor that reads args.dataProvider, so it also works in the composite modal
  function DPCodeEditor(args) {
    var input, defaultValue;
    this.init = function () { input = document.createElement('input'); input.className = 'dp-editor'; args.container.appendChild(input); };
    this.destroy = function () { input.remove(); };
    this.focus = function () { input.focus(); };
    this.loadValue = function () {
      var dp = args.dataProvider;
      defaultValue = dp.rowIsLoaded(args.rowIndex) ? dp.getValueByColName(args.rowIndex, args.column.field) : undefined;
      input.value = defaultValue == null ? '' : defaultValue;
    };
    this.serializeValue = function () { return 'dp:' + input.value; };
    this.applyValue = function (state) { args.dataProvider.setValueByColName(args.rowIndex, args.column.field, state); };
    this.isValueChanged = function () { return input.value !== (defaultValue == null ? '' : String(defaultValue)); };
    this.validate = function () { return { valid: true, msg: null }; };
    this.init();
  }
  DPCodeEditor.usesDataProvider = true;

  function host(id) {
    var el = document.createElement('div');
    el.className = 'grid';
    el.id = id;
    document.getElementById('grids').appendChild(el);
    return el;
  }

  var flexColumns = [
    { id: 'title', name: 'Title', field: 'title', width: 160, editor: Slick.Editors.Text },
    { id: 'effort', name: 'Effort', field: 'effort', width: 90, editor: Slick.Editors.Integer },
    { id: 'done', name: 'Done', field: 'done', width: 80, editor: Slick.Editors.Checkbox, formatter: Slick.Formatters.Checkmark },
    { id: 'code', name: 'Code', field: 'code', width: 120, editor: LegacyUpperEditor }
  ];

  function makeFlexGrid(id) {
    var provider = new FlexLikeProvider(makeStore(6));
    var grid = new Slick.Grid(host(id), provider, flexColumns.map(function (c) { return Object.assign({}, c); }), {
      enableCellNavigation: true, editable: true, autoEdit: false, enableAddRow: true, defaultEditorApi: 'dp', rowHeight: 25
    });
    var events = [];
    grid.onAutoAddNewRow.subscribe(function (e, args) {
      events.push('auto:' + args.column.id);
      args.provider.rowAdd(args.provider.newRow());
      grid.updateRowCount();
    });
    grid.onCellChange.subscribe(function (e, args) { events.push('change:' + args.row + ':' + args.column.id + ':' + args.serializedValue); });
    grid.onAddNewRow.subscribe(function () { events.push('add'); });
    grid.onAfterAutoAddNewRow.subscribe(function (e, args) { events.push('after:' + args.row + ':' + JSON.stringify(args.item)); grid.render(); });
    grid.render();
    return { grid: grid, provider: provider, events: events };
  }
  window.makeFlexGrid = makeFlexGrid;

  function text(grid, row, cell) { var node = grid.getCellNode(row, cell); return node ? node.textContent : null; }

  function editCell(grid, row, cell, selector, value) {
    grid.setActiveCell(row, cell);
    grid.editActiveCell();
    var input = grid.getActiveCellNode().querySelector(selector);
    if (input.type === 'checkbox') { input.checked = value; } else { input.value = value; }
    return grid.getEditorLock().commitCurrentEdit();
  }

  function captureWarnings(fn) {
    var original = console.warn, seen = [];
    console.warn = function (text) { if (String(text).indexOf('[SlickGrid deprecation]') === 0) { seen.push(String(text)); } };
    try { fn(); } finally { console.warn = original; }
    return seen;
  }

  function compositeFor(grid, modalType) {
    var modal = document.getElementById('modal');
    modal.innerHTML = '';
    var containers = grid.getColumns().map(function (c) {
      var div = document.createElement('div');
      div.setAttribute('data-editorid', c.id);
      modal.appendChild(div);
      return div;
    });
    return new Slick.CompositeEditor(grid.getColumns(), containers, { modalType: modalType, destroy: function () { modal.innerHTML = ''; } });
  }

  window.runChecks = function () {
    var out = [], pass = true;
    function check(name, ok, detail) {
      out.push((ok ? 'PASS ' : 'FAIL ') + name + (ok || detail === undefined ? '' : '  -> ' + detail));
      if (!ok) { pass = false; }
    }

    // (a) DataProvider-convention editors on the index-keyed provider
    var f = makeFlexGrid('grid-flex');
    var g = f.grid, p = f.provider;
    check('flex: view row 0 is the last store row', text(g, 0, 0) === 'Task 5', text(g, 0, 0));
    editCell(g, 1, 0, 'input.editor-text', 'Renamed');
    editCell(g, 1, 1, 'input.editor-text', '77');
    editCell(g, 1, 2, 'input.editor-checkbox', true);
    editCell(g, 1, 3, 'input.legacy-editor', 'zz');
    check('flex: built-in and legacy editors write the store row behind view row 1', JSON.stringify(p.store[4]) === JSON.stringify(['Renamed', 77, true, 'ZZ']), JSON.stringify(p.store[4]));
    check('flex: edited cells re-render from the provider', text(g, 1, 0) === 'Renamed' && text(g, 1, 1) === '77' && text(g, 1, 3) === 'ZZ', [text(g, 1, 0), text(g, 1, 1), text(g, 1, 3)].join('/'));
    check('flex: other rows untouched', JSON.stringify(p.store[5]) === JSON.stringify(['Task 5', 25, false, 'c5']), JSON.stringify(p.store[5]));
    f.events.length = 0;
    editCell(g, 6, 0, 'input.editor-text', 'Added');
    check('flex: add-new row commits through onAutoAddNewRow then onAfterAutoAddNewRow, not onAddNewRow',
      f.events.join(' ') === 'auto:title change:6:title:Added after:6:' + JSON.stringify({ title: 'Added' }), f.events.join(' '));
    check('flex: the new store row holds the edit', p.store.length === 7 && p.store[6][0] === 'Added' && text(g, 6, 0) === 'Added', JSON.stringify(p.store[6]));
    f.events.length = 0;
    editCell(g, 7, 3, 'input.legacy-editor', 'new');
    check('flex: a legacy editor on the add-new row writes the row the handler added', p.store.length === 8 && p.store[7][3] === 'NEW' && text(g, 7, 3) === 'NEW', JSON.stringify(p.store[7]));
    check('flex: legacy add-new events', f.events[0] === 'auto:code' && f.events[1] === 'change:7:code:NEW' && f.events[2].indexOf('after:7:') === 0, f.events.join(' '));

    // (b) item-convention editor on a plain array, and deprecation logging
    var items = [{ id: 0, title: 'A', code: 'x' }, { id: 1, title: 'B', code: 'y' }, { id: 2, title: 'C', code: 'z' }];
    var arrayColumns = [
      { id: 'title', name: 'Title', field: 'title', width: 160, editor: ItemSuffixEditor },
      { id: 'code', name: 'Code', field: 'code', width: 120, editor: ItemSuffixEditor },
      { id: 'dp', name: 'DP', field: 'code', width: 120, editor: DPCodeEditor },
      { id: 'text', name: 'Text', field: 'title', width: 120, editor: Slick.Editors.Text }
    ];
    var a = new Slick.Grid(host('grid-array'), items, arrayColumns, { enableCellNavigation: true, editable: true, autoEdit: false });
    var silent = captureWarnings(function () { editCell(a, 0, 0, 'input.item-editor', 'A2'); });
    check('array: unflagged item editor edits the item', items[0].title === 'A2!' && text(a, 0, 0) === 'A2!', items[0].title);
    check('array: no deprecation messages by default', silent.length === 0, silent.join(' || '));
    a.setOptions({ logDeprecatedMethods: true });
    var logs = captureWarnings(function () {
      editCell(a, 1, 0, 'input.item-editor', 'B2');
      editCell(a, 2, 0, 'input.item-editor', 'C2');
      editCell(a, 1, 1, 'input.item-editor', 'y2');
      editCell(a, 1, 2, 'input.dp-editor', 'q');
      editCell(a, 2, 3, 'input.editor-text', 'T');
    });
    check('array: one message per column for the item-convention editor', logs.length === 2 && logs[0].indexOf("editor ItemSuffixEditor for column 'title'") >= 0 && logs[1].indexOf("column 'code'") >= 0, logs.length + ' ' + logs.join(' || '));
    check('array: the message gives the upgrade path', logs[0] && logs[0].indexOf('static usesDataProvider = true') >= 0 && logs[0].indexOf('applyValue(state)') >= 0, logs[0]);
    check('array: flagged custom and built-in editors work and log nothing', items[1].code === 'dp:q' && items[2].title === 'T', JSON.stringify(items));

    // (c) composite editor with DataProvider-convention editors
    var cItems = [{ id: 0, title: 'One', effort: 1, code: 'a' }, { id: 1, title: 'Two', effort: 2, code: 'b' }];
    var cColumns = [
      { id: 'title', name: 'Title', field: 'title', width: 160, editor: Slick.Editors.Text },
      { id: 'effort', name: 'Effort', field: 'effort', width: 90, editor: Slick.Editors.Integer },
      { id: 'code', name: 'Code', field: 'code', width: 120, editor: DPCodeEditor }
    ];
    var c = new Slick.Grid(host('grid-composite'), cItems, cColumns, { enableCellNavigation: true, editable: true, autoEdit: false, enableAddRow: true });
    c.onAddNewRow.subscribe(function (e, args) { cItems.push(args.item); c.updateRowCount(); c.render(); });
    var modal = document.getElementById('modal');
    c.setActiveCell(1, 0);
    c.editActiveCell(compositeFor(c, 'edit'));
    check('composite: editors load the row', modal.querySelector('[data-editorid=title] input').value === 'Two' && modal.querySelector('[data-editorid=code] input').value === 'b');
    modal.querySelector('[data-editorid=title] input').value = 'Two edited';
    modal.querySelector('[data-editorid=effort] input').value = '22';
    modal.querySelector('[data-editorid=code] input').value = 'bb';
    c.getEditorLock().commitCurrentEdit();
    check('composite: edit writes every field of the row', cItems[1].title === 'Two edited' && cItems[1].effort === 22 && cItems[1].code === 'dp:bb', JSON.stringify(cItems[1]));
    check('composite: grid re-rendered the row', text(c, 1, 0) === 'Two edited', text(c, 1, 0));

    c.setActiveCell(2, 0);
    c.editActiveCell(compositeFor(c, 'create'));
    check('composite: create starts empty', modal.querySelector('[data-editorid=title] input').value === '' && modal.querySelector('[data-editorid=code] input').value === '');
    modal.querySelector('[data-editorid=title] input').value = 'Three';
    modal.querySelector('[data-editorid=effort] input').value = '3';
    modal.querySelector('[data-editorid=code] input').value = 'c';
    c.getEditorLock().commitCurrentEdit();
    check('composite: create adds a new item through onAddNewRow', cItems.length === 3 && JSON.stringify(cItems[2]) === JSON.stringify({ title: 'Three', effort: 3, code: 'dp:c' }), JSON.stringify(cItems[2]));
    check('composite: existing rows untouched by create', cItems[0].title === 'One' && cItems[1].title === 'Two edited', JSON.stringify(cItems.slice(0, 2)));

    var fc = makeFlexGrid('grid-flex-composite');
    fc.grid.setColumns(fc.grid.getColumns().slice(0, 3));
    fc.grid.setActiveCell(0, 0);
    fc.grid.editActiveCell(compositeFor(fc.grid, 'edit'));
    modal.querySelector('[data-editorid=title] input').value = 'Flex modal';
    modal.querySelector('[data-editorid=effort] input').value = '9';
    fc.grid.getEditorLock().commitCurrentEdit();
    check('composite on the index-keyed provider writes the store row', JSON.stringify(fc.provider.store[5].slice(0, 2)) === JSON.stringify(['Flex modal', 9]), JSON.stringify(fc.provider.store[5]));

    out.push(pass ? 'ALL CHECKS PASSED' : 'SOME CHECKS FAILED');
    document.getElementById('checkResults').textContent = out.join('\\n');
    return { pass: pass, out: out };
  };
</script>
</body>
</html>`;

describe('Quirk - editor dual dispatch', { retries: 1 }, () => {
  beforeEach(() => {
    cy.intercept('GET', '/quirk-editor-dual-dispatch-harness.html', {
      statusCode: 200,
      headers: { 'content-type': 'text/html' },
      body: harnessHtml,
    });
    cy.visit(`${Cypress.config('baseUrl')}/quirk-editor-dual-dispatch-harness.html`);
    cy.window().its('runChecks').should('exist');
  });

  it('edits an index-keyed provider, adds rows through the new events, keeps item editors working, and runs the composite editor with DataProvider editors', () => {
    cy.window().then((win: any) => {
      const result = win.runChecks();
      const failures = result.out.filter((line: string) => line.startsWith('FAIL'));
      expect(failures, result.out.join('\n')).to.have.length(0);
    });
    cy.get('#checkResults').should('contain', 'ALL CHECKS PASSED');
  });

  it('adds a row to the index-keyed provider by typing into the add-new row', () => {
    cy.window().then((win: any) => {
      win.flex = win.makeFlexGrid('grid-typed');
    });
    cy.get('#grid-typed .slick-row[data-row="6"] .slick-cell.l0').click();
    cy.get('#grid-typed .slick-row[data-row="6"] .slick-cell.l0 input.editor-text').type('Typed{enter}');
    cy.window().should((win: any) => {
      expect(win.flex.provider.store.length).to.eq(7);
      expect(win.flex.provider.store[6][0]).to.eq('Typed');
      expect(win.flex.events[0]).to.eq('auto:title');
      expect(win.flex.events[win.flex.events.length - 1]).to.match(/^after:6:/);
    });
    cy.get('#grid-typed .slick-row[data-row="6"] .slick-cell.l0').should('have.text', 'Typed');
    cy.get('#grid-typed .slick-row[data-row="7"]').should('exist');
  });
});
