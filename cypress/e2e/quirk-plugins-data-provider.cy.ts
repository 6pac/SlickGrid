/**
 * Plugins on data providers (DataProvider Phase 5).
 *
 * - CellExternalCopyManager on an index-keyed, FlexTable-like provider (value arrays, reversed rowIndexMap,
 *   rowData() a copy): real Ctrl+C / Ctrl+V copy and paste the store rows behind the view rows, through
 *   built-in (DataProvider-convention) and legacy bf (unflagged, defaultEditorApi: 'dp') editors.
 * - CheckboxSelectColumn on the same kind of provider and on a DataView: real clicks select rows; on the
 *   provider, Slick.RowKeySelection keeps the checked rows on their data through a provider sort; on the
 *   DataView, select all still goes through the DataView selected-ids path.
 *
 * The Clipboard API transport is stubbed, as in clipboard-api.cy.ts (headless runners deny clipboard access).
 */

const harnessHtml = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <title>Harness: plugins on data providers</title>
  <link rel="stylesheet" href="/dist/styles/css/slick-alpine-theme.css"/>
  <style> .grid { width: 600px; height: 250px; } </style>
</head>
<body>
<div id="gridCopy" class="grid"></div>
<div id="gridCheck" class="grid"></div>
<div id="gridDataView" class="grid"></div>
<script src="/dist/browser/slick.core.js"></script>
<script src="/dist/browser/slick.interactions.js"></script>
<script src="/dist/browser/slick.grid.js"></script>
<script src="/dist/browser/slick.dataview.js"></script>
<script src="/dist/browser/slick.editors.js"></script>
<script src="/dist/browser/plugins/slick.cellrangedecorator.js"></script>
<script src="/dist/browser/plugins/slick.cellrangeselector.js"></script>
<script src="/dist/browser/plugins/slick.cellselectionmodel.js"></script>
<script src="/dist/browser/plugins/slick.rowselectionmodel.js"></script>
<script src="/dist/browser/plugins/slick.cellexternalcopymanager.js"></script>
<script src="/dist/browser/plugins/slick.checkboxselectcolumn.js"></script>
<script>
  var clipStore = { text: '' };
  window.clipStore = clipStore;
  Object.defineProperty(navigator, 'clipboard', {
    configurable: true,
    value: {
      writeText: function (t) { clipStore.text = t; return Promise.resolve(); },
      readText: function () { return Promise.resolve(clipStore.text); }
    }
  });

  var COL_NAMES = ['name', 'code', 'note'];

  function FlexLikeProvider(store) {
    var self = this;
    this.dataProviderType = 'Flex.';
    this.store = store;
    this.rowIndexMap = store.map(function (_, i) { return store.length - 1 - i; });
    this.version = 0;
    this.onRowsChanged = new Slick.Event();
    this.onRowCountChanged = new Slick.Event();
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
    storeRow: function (row) { var i = this.rowIndexMap[row]; return i === undefined ? undefined : this.store[i]; },
    rowData: function (row) {
      var values = this.storeRow(row), dict = {};
      if (!values) { return undefined; }
      COL_NAMES.forEach(function (name, i) { dict[name] = values[i]; });
      return dict;
    },
    getValueByColName: function (row, name) { var v = this.storeRow(row); return v ? v[COL_NAMES.indexOf(name)] : undefined; },
    setValueByColName: function (row, name, value) { this.storeRow(row)[COL_NAMES.indexOf(name)] = value; },
    getValueByColObject: function (row, column) { var v = this.storeRow(row); return v ? v[column.viewColIndex] : undefined; },
    setValueByColObject: function (row, column, value) { this.storeRow(row)[column.viewColIndex] = value; },
    rowKey: function (row) { return this.keys.rowKey(row); },
    rowIndexFromKey: function (key) { return this.keys.rowIndexFromKey(key); },
    keyVersion: function () { return this.keys.keyVersion(); },
    reverse: function () {
      this.rowIndexMap = this.rowIndexMap.slice().reverse();
      this.version++;
      this.onRowsChanged.notify({});
    }
  };

  function makeStore(count) {
    var store = [];
    for (var i = 0; i < count; i++) { store.push(['Name ' + i, 'code' + i, 'note' + i]); }
    return store;
  }

  // an old-fork (bf) editor: unflagged, loadValue() / applyValue(state) through grid.getDataProvider() at args.rowIndex
  function LegacyUpperEditor(args) {
    var input, defaultValue;
    this.init = function () { input = document.createElement('input'); args.container.appendChild(input); };
    this.destroy = function () { input.remove(); };
    this.focus = function () { input.focus(); };
    this.loadValue = function () { defaultValue = args.grid.getDataProvider().getValueByColName(args.rowIndex, args.column.field); input.value = defaultValue == null ? '' : defaultValue; };
    this.serializeValue = function () { return input.value; };
    this.applyValue = function (state) { args.grid.getDataProvider().setValueByColName(args.rowIndex, args.column.field, String(state).toUpperCase()); };
    this.isValueChanged = function () { return input.value !== String(defaultValue); };
    this.validate = function () { return { valid: true, msg: null }; };
    this.init();
  }

  // copy / paste grid
  var copyProvider = new FlexLikeProvider(makeStore(5));
  var gridCopy = new Slick.Grid('#gridCopy', copyProvider, [
    { id: 'name', name: 'Name', field: 'name', width: 140 },
    { id: 'code', name: 'Code', field: 'code', width: 120, editor: Slick.Editors.Text },
    { id: 'note', name: 'Note', field: 'note', width: 120, editor: LegacyUpperEditor }
  ], { enableCellNavigation: true, editable: true, autoEdit: false, defaultEditorApi: 'dp', rowHeight: 25 });
  gridCopy.setSelectionModel(new Slick.CellSelectionModel());
  gridCopy.registerPlugin(new Slick.CellExternalCopyManager());
  window.gridCopy = gridCopy;
  window.copyProvider = copyProvider;

  // checkbox select on the provider, with key-based selection
  var checkProvider = new FlexLikeProvider(makeStore(6));
  var checkbox = new Slick.CheckboxSelectColumn({ hideInFilterHeaderRow: true });
  var gridCheck = new Slick.Grid('#gridCheck', checkProvider, [checkbox.getColumnDefinition(),
    { id: 'name', name: 'Name', field: 'name', width: 140 }
  ], { enableCellNavigation: true, multiSelect: true, rowHeight: 25 });
  gridCheck.setSelectionModel(new Slick.RowSelectionModel({ selectActiveRow: false }));
  gridCheck.registerPlugin(checkbox);
  var keySelection = new Slick.RowKeySelection(gridCheck);
  checkProvider.onRowsChanged.subscribe(function () { gridCheck.invalidate(); });
  window.gridCheck = gridCheck;
  window.checkProvider = checkProvider;
  window.keySelection = keySelection;
  window.checkboxPlugin = checkbox;

  // checkbox select on a DataView
  var dataView = new Slick.Data.DataView();
  var items = [];
  for (var i = 0; i < 6; i++) { items.push({ id: 'id' + i, name: 'Item ' + i }); }
  dataView.setItems(items);
  var dvCheckbox = new Slick.CheckboxSelectColumn({ hideInFilterHeaderRow: true, applySelectOnAllPages: true });
  var gridDataView = new Slick.Grid('#gridDataView', dataView, [dvCheckbox.getColumnDefinition(),
    { id: 'name', name: 'Name', field: 'name', width: 140 }
  ], { enableCellNavigation: true, multiSelect: true, rowHeight: 25 });
  gridDataView.setSelectionModel(new Slick.RowSelectionModel({ selectActiveRow: false }));
  gridDataView.registerPlugin(dvCheckbox);
  dataView.syncGridSelection(gridDataView, true);
  dataView.onRowCountChanged.subscribe(function () { gridDataView.updateRowCount(); gridDataView.render(); });
  dataView.onRowsChanged.subscribe(function (e, args) { gridDataView.invalidateRows(args.rows); gridDataView.render(); });
  window.gridDataView = gridDataView;
  window.dataView = dataView;
  window.dvCheckbox = dvCheckbox;
</script>
</body>
</html>`;

describe('Quirk - plugins on data providers', { retries: 1 }, () => {
  beforeEach(() => {
    cy.intercept('GET', '/quirk-plugins-data-provider-harness.html', {
      statusCode: 200,
      headers: { 'content-type': 'text/html' },
      body: harnessHtml,
    });
    cy.visit(`${Cypress.config('baseUrl')}/quirk-plugins-data-provider-harness.html`);
    cy.window().its('gridCopy').should('exist');
  });

  it('copies and pastes the store rows of an index-keyed provider with Ctrl+C / Ctrl+V', () => {
    // view row 0 is the last store row
    cy.get('#gridCopy .slick-row[data-row="0"] .slick-cell.l0').should('have.text', 'Name 4').click();
    cy.window().then((win: any) => win.gridCopy.getSelectionModel().setSelectedRanges([new win.Slick.Range(0, 0, 0, 2)]));
    cy.get('#gridCopy .slick-cell.active').realPress(['Control', 'C']);
    cy.window().its('clipStore.text').should('eq', 'Name 4\tcode4\tnote4\r\n');

    cy.get('#gridCopy .slick-row[data-row="2"] .slick-cell.l0').click();
    cy.get('#gridCopy .slick-cell.active').realPress(['Control', 'V']);
    cy.window().should((win: any) => {
      expect(win.copyProvider.store[2]).to.deep.eq(['Name 4', 'code4', 'NOTE4']);
      expect(win.copyProvider.store[4]).to.deep.eq(['Name 4', 'code4', 'note4']);
    });
    cy.get('#gridCopy .slick-row[data-row="2"] .slick-cell.l2').should('have.text', 'NOTE4');
  });

  it('checks rows of an index-keyed provider and keeps them on their data through a provider sort', () => {
    cy.get('#gridCheck .slick-row[data-row="0"] .slick-cell.l0 input[type=checkbox]').click();
    cy.get('#gridCheck .slick-row[data-row="1"] .slick-cell.l0 input[type=checkbox]').click();
    cy.window().should((win: any) => {
      expect(win.checkboxPlugin._isUsingDataView).to.eq(false);
      expect(win.gridCheck.getSelectedRows().slice().sort()).to.deep.eq([0, 1]);
      expect(win.keySelection.getSelectedKeys().slice().sort()).to.deep.eq([4, 5]);
    });

    cy.window().then((win: any) => win.checkProvider.reverse());
    cy.window().should((win: any) => {
      expect(win.gridCheck.getSelectedRows().slice().sort()).to.deep.eq([4, 5]);
    });
    cy.get('#gridCheck .slick-row[data-row="5"] .slick-cell.l1').should('have.text', 'Name 5');
    cy.get('#gridCheck .slick-row[data-row="5"] .slick-cell.l0 input[type=checkbox]').should('be.checked');
    cy.get('#gridCheck .slick-row[data-row="0"] .slick-cell.l0 input[type=checkbox]').should('not.be.checked');

    cy.get('#gridCheck .slick-header-column input[type=checkbox]').click();
    cy.window().should((win: any) => {
      expect(win.gridCheck.getSelectedRows().length).to.eq(6);
      expect(win.keySelection.getSelectedKeys().length).to.eq(6);
    });
  });

  it('keeps the DataView selected-ids path for select all on a DataView', () => {
    cy.window().its('dvCheckbox._isUsingDataView').should('eq', true);
    cy.get('#gridDataView .slick-header-column input[type=checkbox]').click();
    cy.window().should((win: any) => {
      expect(win.gridDataView.getSelectedRows().length).to.eq(6);
      expect(win.dataView.getAllSelectedIds().length).to.eq(6);
    });
    cy.get('#gridDataView .slick-row[data-row="3"] .slick-cell.l0 input[type=checkbox]').click();
    cy.window().should((win: any) => {
      expect(win.dataView.getAllSelectedIds()).not.to.include('id3');
    });
  });
});
