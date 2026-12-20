import type { Column, FormatterResultWithHtml, FormatterResultWithText, ItemMetadata } from './index.js';
import type { SlickGrid } from '../slick.grid.js';
import type { SlickDataView } from '../slick.dataview.js';

/**
 * A stable row identity. On an id-keyed source (`rowKeyType: 'id'`) it is the item's id property;
 * on an index-keyed source (`rowKeyType: 'index'`) it is the row's index in the underlying store,
 * e.g. a FlexTable base-table row index, which survives filter, sort, group and paging.
 */
export type RowKey = number | string;

/** How a provider identifies rows: by an id property on each item, or by an index into its store. */
export type RowKeyType = 'id' | 'index';

/** Translates a grid column index to the column's field name, for sources addressed by name. */
export type DataProviderColNameFn = (colIndex: number) => string | undefined;

export interface DataProviderOption {
  /** Item property holding the row id; defaults to the DataView's `getIdPropertyName()`, else `id`. */
  idProperty?: string;

  /** Forces the key type instead of detecting it from the source. */
  rowKeyType?: RowKeyType;

  /** DictProvider only: the row index its single row answers to (default 0). */
  dictRow?: number;
}

/** `dataProviderType` values of the built-in providers, plus the bf FlexTable classes' `'Flex.'`. */
export type DataProviderTypeName = 'plain javascript object' | 'Slick.DataView' | 'dict' | 'Flex.';

/** What a grid binds to: a plain array of items, a `SlickDataView`, or a data provider of your own. */
export type GridDataSource<T = any> = T[] | SlickDataView<any> | SlickDataProvider<T>;

/**
 * The uniform data API the grid reads and writes rows through, whatever the source:
 * a plain array, a Slick.DataView, or an external provider (e.g. a FlexTable adaptor).
 * Every `row` argument is a view row index, the same index the grid passes to formatters and editors.
 */
export interface SlickDataProvider<T = any> {
  /**
   * Identifies the provider's source type, so a formatter, editor or plugin can take source-specific action on
   * `getSourceObject()`: one of the `Slick.DataProviderType` values for the built-in providers, or the external
   * provider's own (the bf FlexTable classes use `'Flex.'`). Note that an editor's `args.dataProvider` is a `'dict'`
   * provider inside the composite editor and for an add-new row edit applied to a new item; `args.grid.getDataProvider()`
   * is always the grid's own.
   */
  dataProviderType: DataProviderTypeName | (string & {});

  /** Replaces the source object; the new source must be of the same type. */
  setSourceObject(dataObject: any): void;

  /** The raw source object: the array, the DataView, the dict, or the external provider's own source. */
  getSourceObject(): any;

  colIndexFromName?: ((colName: string) => number | undefined) | null;
  colNameFromIndex?: ((colIndex: number) => string | undefined) | null;
  colNameArray?: (() => string[]) | null;
  colIndexesByName?: (() => Record<string, number>) | null;

  rowCount(): number;
  rowCountUnfiltered?(): number;
  rowIsLoaded(row: number): boolean;
  rowMetadata(row: number): ItemMetadata | null;
  /** Whether `rowMetadata()` can return metadata at all, so the grid scans the rows for colspans only when it can. When absent, the grid scans an external provider's rows. */
  hasRowMetadata?(): boolean;

  /** The row's item, the same object the source holds where the source has one. */
  rowData(row: number): T;
  rowDataAsDict(row: number): T;
  rowDataAsArray?(row: number, colNames?: string[]): any[];
  getRowProps(row: number): any;
  setRowProps(row: number, value: any): void;

  getValue(row: number, colIndexOrName: number | string): any;
  setValue(row: number, colIndexOrName: number | string, value: any): void;
  getValueByColName(row: number, colName: string): any;
  setValueByColName(row: number, colName: string, value: any): void;
  getValueByColIndex(row: number, colIndex: number): any;
  setValueByColIndex(row: number, colIndex: number, value: any): void;
  getValueByColObject(row: number, column: Column): any;
  setValueByColObject(row: number, column: Column, value: any): void;

  /** Adds a row before view row `atIndex` (at the end when omitted) and returns its view row, or -1 if it is not in view. */
  rowAdd(row: T, atIndex?: number, expandRowLists?: boolean): number;
  /** Adds rows before view row `atIndex` (at the end when omitted) and returns the last one's view row, or -1. */
  rowsAdd(rows: T[], atIndex?: number, expandRowLists?: boolean): number;
  rowsRemove(atIndex: number, count: number): void;
  newRow(): T;

  /** Shallow copy of a row; takes a view row index (a row object is still accepted for old callers). */
  cloneRow(row: number | T): T;
  /** Whether two rows differ in the given columns (all columns when omitted); takes view row indexes or row objects. */
  rowsDifferent(row1: number | T, row2: number | T, colNames?: string[]): boolean;
  /** First view row at or after `startRow` whose column holds `value`, or -1. */
  findValue(value: any, colIndexOrName: number | string, startRow?: number, useNonStrictEquality?: boolean): number;

  // row identity, so that id-keyed and index-keyed sources work side by side

  rowKeyType: RowKeyType;
  /** Stable key of the row at view row `row`. */
  rowKey(row: number): RowKey;
  /** Current view row for a key, or undefined when the row is filtered out or gone. */
  rowIndexFromKey(key: RowKey): number | undefined;
  /** The keyed row's item, even when it is filtered out of the view. */
  rowDataFromKey?(key: RowKey): T | undefined;
  /** Changes whenever keys held by callers may have been renumbered; drop key caches when it does. */
  keyVersion?(): number;
  mapRowsToKeys?(rows: number[]): RowKey[];
  mapKeysToRows?(keys: RowKey[]): number[];
}

/** Formatter using the DataProvider convention: no materialized item, values are read through the provider. */
export type DataProviderFormatter<T = any> = ((
  row: number,
  cell: number,
  value: any,
  columnDef: Column<T>,
  grid: SlickGrid,
  dataProvider: SlickDataProvider<T>,
  hasRow: boolean
) => string | HTMLElement | DocumentFragment | FormatterResultWithHtml | FormatterResultWithText) & { usesDataProvider: true; callForUnloadedRows?: boolean; };

/** Column `asyncPostRender` using the DataProvider convention: the grid in place of the row's item. */
export type DataProviderAsyncPostRender = ((domCellNode: HTMLElement, row: number, grid: SlickGrid, columnDef: Column, process?: boolean) => void) & { usesDataProvider: true; };
