---
title: Data providers
---

# Data providers

The grid reads and writes every row through a **data provider**: one uniform API in front of whatever holds the data. A plain array, a `SlickDataView`, or your own store (such as a column-oriented table that never builds row objects) all look the same to the grid, its formatters, editors and plugins.

Read this chapter when you feed the grid from something other than an array or a DataView, when you write formatters or editors that must work on any source, or when the console shows a `[SlickGrid deprecation]` message.

## Concepts

### There is always a provider

You pass the grid a plain array, a `SlickDataView`, or a provider. The grid wraps an array or a DataView in a built-in provider and uses a provider as it is. Any other object is rejected (see [Your own source](#your-own-source)). Either way, `grid.getDataProvider()` returns it:

```ts
const grid = new SlickGrid('#myGrid', items, columns, options);
const provider = grid.getDataProvider();

provider.rowCount();                        // number of view rows
provider.getValueByColName(3, 'title');     // one value
provider.setValueByColName(3, 'title', 'x');
provider.rowData(3);                        // the row's item, where the source has one
```

Every `row` argument is a **view row**: the same index the grid passes to formatters and editors.

| Source you pass | `dataProviderType` | Row keys (`rowKeyType`) |
| --- | --- | --- |
| Plain array of items | `'plain javascript object'` | item `id` when items have one, else `'index'` |
| `SlickDataView` | `'Slick.DataView'` | `'id'` (the DataView's `idProperty`) |
| Your own provider | its own string | its own; if it has none, item ids when its rows carry one, else `'index'` |

The built-in providers are created by `Slick.DataProviderFactory(source)`. The array and DataView providers are also exposed as `Slick.ArrayDataProvider` and `Slick.DataViewDataProvider` (`SlickArrayDataProvider` and `SlickDataViewDataProvider` in the ESM build).

### Your own source

The grid binds only to an array, a DataView, or a provider. An object with `getLength()` and `getItem()` is not a source on its own. To bind anything else, extend `SlickBaseDataProvider` (`Slick.BaseDataProvider`). A subclass sets a `dataProviderType` string and implements `rowCount()` and `rowData(row)`:

```ts
class RowCacheProvider extends Slick.BaseDataProvider {
  dataProviderType = 'app.RowCache';

  rowCount() { return this.dataObject.total; }
  rowData(row) { return this.dataObject.rows[row]; }
  rowMetadata(row) { return this.dataObject.rows[row]?.isTotal ? { cssClasses: 'row-total' } : null; }
}

const grid = new SlickGrid('#myGrid', new RowCacheProvider(cache), columns, options);
```

The constructor stores its first argument as `this.dataObject`, which `getSourceObject()` returns. The base class supplies the rest of the provider API from the two methods. Override these where the defaults do not fit:

| Method | Default |
| --- | --- |
| `rowMetadata(row)` | `null`: no item metadata |
| `getValueByColName(row, field)` | `rowData(row)[field]`. Override it on a column store, so a cell is read without building a row |
| `setValueByColName(row, field, value)` | writes to `rowData(row)`, so that must be the stored object |
| `rowIsLoaded(row)` | `rowData(row)` is present. Override it on a lazy source |
| `rowAdd`, `rowsAdd`, `rowsRemove`, `setRowProps` | throw "not supported" |
| row keys (`rowKey`, `rowIndexFromKey`, …) | item ids when rows have an `id` (or the `idProperty` in the constructor's third argument, `options`), else the view row |

The grid reads every cell of such a provider through `getValueByColObject()`, which calls `getValueByColName()`, and checks `rowIsLoaded()` before formatting a row. [Providing data to the grid](/in-depth/providing-data#_4-bind-your-own-source) has a column-store example.

### A provider in the `dataProvider` option

You can also pass the provider as the `dataProvider` option:

```ts
const grid = new SlickGrid('#myGrid', myProvider, columns, { dataProvider: myProvider });
```

The option is read once, at construction. After that, `grid.setData(newSource)` hands the new source to the provider's `setSourceObject()`. The new source must be of the same type as the old one.

The grid's hot path calls `rowCount()`, `rowIsLoaded(row)`, `rowMetadata(row)` and `getValueByColObject(row, column)`, plus `rowData(row)` for item-convention formatters and editors. A provider that addresses columns by index can expose `colIndexFromName(field)`. The grid then stores each column's index in `column.viewColIndex`, so `getValueByColObject()` avoids a name lookup per cell.

### Row keys

A view row index changes whenever you sort, filter or page. A **row key** does not. That is what selection, pinning and plugins hold on to.

- **Id-keyed** sources (`rowKeyType: 'id'`): the key is the item's id. This is the DataView.
- **Index-keyed** sources (`rowKeyType: 'index'`): the key is the row's index in the underlying store, as in a table whose view is a `rowIndexMap` from view rows to store rows.

Both kinds can coexist on one page. `provider.rowKey(row)` and `provider.rowIndexFromKey(key)` convert between the two. `Slick.RowIndexMapKeys` implements both for a `rowIndexMap` source. A provider without key methods gets them filled in. When its rows are items with an id (the provider's `idProperty`, else its `getIdPropertyName()`, else `id`), the keys are those ids. Otherwise they are view rows, which is how the grid identified id-less rows before providers existed. Rows without an id, such as group rows, are keyed by their view row either way.

If a hard delete renumbers store indexes, the provider's `keyVersion()` changes. Any keys you hold must then be remapped, for example with `Slick.RowIndexMapKeys.remapAfterRemove(keys, removedKeys)`.

### Two calling conventions

Formatters, column `asyncPostRender` callbacks and editors can be called in either of two conventions:

| | Item convention (the original) | DataProvider convention |
| --- | --- | --- |
| Formatter | `(row, cell, value, columnDef, dataContext, grid)` | `(row, cell, value, columnDef, grid, dataProvider, hasRow)` |
| `asyncPostRender` | `(cellNode, row, dataContext, columnDef, process)` | `(cellNode, row, grid, columnDef, process)` |
| Editor | `loadValue(item)` / `applyValue(item, state)` | `loadValue()` / `applyValue(state)` through `args.dataProvider` at `args.rowIndex` |

The DataProvider convention never needs a materialized row object. It works on any source and is the current contract. The item convention keeps existing code working.

The grid decides per function:

1. **The function's own flag wins.** A formatter or `asyncPostRender` carries `usesDataProvider: true | false`; an editor class carries `static usesDataProvider = true | false`.
2. **Unflagged functions follow the grid default.** `defaultFormatterApi` and `defaultEditorApi` are `'item'` (the default) or `'dp'`.

All built-in `Slick.Formatters` and `Slick.Editors`, and the composite editor, are flagged DataProvider and also accept item-convention calls. Plugin column formatters, such as checkbox select, row move, row detail and group rows, declare `false`.

### Identifying the source

The provider does not hide the raw data. `provider.getSourceObject()` returns the array, DataView or store behind it, and `provider.dataProviderType` says which. Compare it against `Slick.DataProviderType` (`Array`, `DataView`, `Dict`, `Flex`) or your provider's own string:

```ts
const provider = grid.getDataProvider();
if (provider.dataProviderType === Slick.DataProviderType.DataView) {
  const dataView = provider.getSourceObject();   // the SlickDataView
  dataView.getItemById(provider.rowKey(row));
}
```

::: warning The dict provider
Inside the composite editor, and when an add-new-row edit is applied to a new item, an editor's `args.dataProvider` is a one-row `'dict'` provider over the form values or the new item. It is not the grid's provider. Code that needs the real source must use `args.grid.getDataProvider()`, which is always the grid's own.
:::

## Walkthrough

### 1. Write a DataProvider formatter

Wrap the function in `Slick.markDPFormatter()`, which sets `usesDataProvider = true`:

```ts
const statusFormatter = Slick.markDPFormatter((row, cell, value, columnDef, grid, dataProvider, hasRow) => {
  const due = dataProvider.getValueByColName(row, 'due');
  return due < Date.now() ? `<b>${value}</b>` : value;
});
```

`value` is already the cell's value. By default the formatter is not called for rows that are not loaded, nor for the add-new row. Set `callForUnloadedRows: true` on the formatter to be called for them with `hasRow` false.

A formatter that only reads `row`, `cell` and `value` is correct in both conventions. Flag it `usesDataProvider = true` (the `DualFormatter` type).

### 2. Write a DataProvider editor

```ts
class UpperEditor {
  static usesDataProvider = true;

  constructor(args) { this.args = args; /* build the input */ }

  loadValue() {
    const { dataProvider, rowIndex, column } = this.args;
    this.value = dataProvider.rowIsLoaded(rowIndex) ? dataProvider.getValueByColName(rowIndex, column.field) : '';
    this.input.value = this.value;
  }

  applyValue(state) {
    this.args.dataProvider.setValueByColName(this.args.rowIndex, this.args.column.field, state);
  }

  // serializeValue, isValueChanged, validate, focus, destroy: unchanged
}
```

`loadValue()` is also called for a row that is not loaded, such as the add-new row. Check `rowIsLoaded()` first.

Use `args.dataProvider`, not `args.grid.getDataProvider()`, so the editor also works in the composite editor.

### 3. Add rows from the add-new row

With `enableAddRow`, committing an edit on the add-new row fires `onAutoAddNewRow({ column, provider })` first.

- **If a handler adds the row**, the edit is applied to it as a normal cell edit. `onAfterAutoAddNewRow({ column, provider, item, row })` then reports the new row.
- **Otherwise** the grid builds an item with `provider.newRow()`, applies the edit to it, and fires `onAddNewRow` as before. Then `onAfterAutoAddNewRow` fires with `row` undefined.

### 4. Keep a selection on its rows

`DataView.syncGridSelection()` works only on a DataView. `Slick.RowKeySelection` does the same job by row key on any provider:

```ts
const selection = new Slick.RowKeySelection(grid, { preserveHidden: true });
selection.onSelectedRowKeysChanged.subscribe((e, { keys, rows }) => { /* ... */ });

selection.getSelectedKeys();
selection.setSelectedKeys([12, 40]);
```

It re-selects automatically on the provider's or source's `onRowsChanged` / `onRowCountChanged` events. Sources without those events need a call to `selection.refresh()` after a sort, filter or page change.

### 5. Turn on deprecation logging

```ts
const options = { logDeprecatedMethods: true };
```

Every formatter, `asyncPostRender` or editor the grid calls through a superseded convention is logged once per column with `console.warn`. Each message gives the upgrade path, with a before/after snippet. Turn it on in development, open each page, and work through the list.

## Migrating item-convention code

Each `[SlickGrid deprecation]` message matches one recipe below.

### Formatter called in the item convention

> formatter myFormatter for column 'title' is called in the item convention

Rewrite it to the DataProvider signature, reading through `dataProvider` instead of `dataContext`, and flag it:

```ts
// Before
function myFormatter(row, cell, value, columnDef, dataContext, grid) {
  return `${dataContext.first} ${dataContext.last}`;
}

// After
const myFormatter = Slick.markDPFormatter((row, cell, value, columnDef, grid, dataProvider, hasRow) =>
  `${dataProvider.getValueByColName(row, 'first')} ${dataProvider.getValueByColName(row, 'last')}`);
```

If the formatter reads only `row`, `cell` and `value`, set `myFormatter.usesDataProvider = true` without changing it.

If it must stay as it is, set `myFormatter.usesDataProvider = false`. That declares the item convention and silences the message.

### Formatter relying on `defaultFormatterApi: 'dp'`

> formatter myFormatter … has no usesDataProvider flag; it is called in the DataProvider convention … only because the grid sets defaultFormatterApi: 'dp'

The formatter already works. Flag it with `Slick.markDPFormatter(myFormatter)`, so it keeps working on a grid with the default `'item'`.

### `asyncPostRender` called in the item convention

```ts
// Before
function renderChart(node, row, dataContext, columnDef, process) { draw(node, dataContext.series); }

// After
function renderChart(node, row, grid, columnDef, process) {
  draw(node, grid.getDataProvider().getValueByColName(row, 'series'));
}
renderChart.usesDataProvider = true;
```

### Editor called in the item convention

> editor MyEditor for column 'title' is called in the item convention loadValue(item) / applyValue(item, state)

```ts
// Before
loadValue(item) { this.value = item[this.args.column.field]; }
applyValue(item, state) { item[this.args.column.field] = state; }

// After
static usesDataProvider = true;
loadValue() {
  const dp = this.args.dataProvider;
  if (dp.rowIsLoaded(this.args.rowIndex)) {
    this.value = dp.getValueByColName(this.args.rowIndex, this.args.column.field);
  }
}
applyValue(state) { this.args.dataProvider.setValueByColName(this.args.rowIndex, this.args.column.field, state); }
```

For a function-style editor, set `MyEditor.usesDataProvider = true` after the function.

An editor that must stay as it is declares `static usesDataProvider = false`.

### Editor relying on `defaultEditorApi: 'dp'`

> editor MyEditor … has no static usesDataProvider flag; it is called in the DataProvider convention … only because the grid sets defaultEditorApi: 'dp'

Add `static usesDataProvider = true` (or `MyEditor.usesDataProvider = true`). If the editor reads `args.grid.getDataProvider()`, switch it to `args.dataProvider` so it also works in the composite editor.

### Code that calls DataView methods on `grid.getData()`

Code such as `grid.getData().getItemById(id)` assumes a DataView. Use the provider instead, or check the source type first:

| DataView-only code | Any provider |
| --- | --- |
| `dataView.getItem(row)` | `grid.getDataItem(row)` or `provider.rowData(row)` |
| `dataView.getRowById(id)` | `provider.rowIndexFromKey(key)` |
| `dataView.getItemById(id)` | `provider.rowDataFromKey?.(key)` |
| `item[dataView.getIdPropertyName()]` | `provider.rowKey(row)` |
| `dataView.syncGridSelection(grid)` | `new Slick.RowKeySelection(grid)` |
| `dataView.getLength()` | `grid.getDataLength()` |

## Plugin support

| Works with any provider | DataView only |
| --- | --- |
| Row, cell and hybrid selection models, cell range selector and decorator, row move managers (both), cell, context and header menus, header buttons, custom and auto tooltips, cell copy manager, resizer, state | Draggable grouping, pager |
| Row detail view: it follows rows by their key, so details stay on their rows through a provider sort or filter. On an index-keyed provider, pass `expandDetailView()` and the other item methods an item the plugin handed out (event args, `getExpandedRows()`) or the row key, and return the same item from `process`; a `keyVersion()` change collapses the open details | |
| Checkbox select column (`applySelectOnAllPages` needs a DataView) | |
| External copy manager: on arrays and DataViews it writes to the row items; on other providers it reads and writes through the provider, and an overflowing paste adds rows with `rowAdd(newRow())` | |

## Common pitfalls and notes

- **`rowData()` may be a copy.** A column-oriented provider builds a fresh object per call, so writing to it changes nothing. Write through `setValueByColName()` / `setValueByColObject()`. This is the main reason to move editors to the DataProvider convention.
- **The add-new row is not loaded.** `rowIsLoaded(row)` is false there, and on rows a lazy provider has not fetched yet.
- **Held keys can be renumbered.** On an index-keyed source, a hard delete can renumber store indexes. Watch `keyVersion()`.
- **`setData()` cannot change the source type** of a provider passed as `options.dataProvider`.

## See also

- [Providing data to the grid](/in-depth/providing-data) — arrays, DataViews, your own provider and item metadata.
- [DataView](/in-depth/dataview)
- [Formatters](/in-depth/formatters) and [Cell editors](/in-depth/custom-editors)
- [Selection models](/in-depth/selection)
- Grid methods: [`getDataProvider`](/reference/grid#m-getDataProvider), [`setData`](/reference/grid#m-setData), [`getDataItem`](/reference/grid#m-getDataItem), [`editorUsesDataProvider`](/reference/grid#m-editorUsesDataProvider).
- Grid options: [`dataProvider`](/reference/grid#opt-dataProvider), [`defaultFormatterApi`](/reference/grid#opt-defaultFormatterApi), [`defaultEditorApi`](/reference/grid#opt-defaultEditorApi), [`logDeprecatedMethods`](/reference/grid#opt-logDeprecatedMethods).
