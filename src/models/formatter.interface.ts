import type { Column, FormatterResultWithHtml, FormatterResultWithText } from './index.js';
import type { DataProviderFormatter } from './dataProvider.interface.js';
import type { SlickGrid } from '../slick.grid.js';

/** Properties a formatter function can carry to tell the grid how to call it. */
export interface FormatterFlags {
  /**
   * `true`: the formatter uses the DataProvider convention `(row, cell, value, columnDef, grid, dataProvider, hasRow)`.
   * `false`: it uses the item convention `(row, cell, value, columnDef, dataContext, grid)`, even when the grid's
   * `defaultFormatterApi` is `'dp'`. Unset: the grid's `defaultFormatterApi` decides.
   */
  usesDataProvider?: boolean;

  /** Also call the formatter for rows that are not loaded yet and for the add-new row, with `hasRow` false (no `dataContext`). */
  callForUnloadedRows?: boolean;
}

/** Formatter using the item convention: the row's item is passed as `dataContext`. */
export declare type Formatter<T = any> = ((row: number, cell: number, value: any, columnDef: Column<T>, dataContext: T, grid: SlickGrid) => string | HTMLElement | DocumentFragment | FormatterResultWithHtml | FormatterResultWithText) & FormatterFlags;

/** A formatter in either convention; the grid calls each in its own convention. */
export declare type AnyFormatter<T = any> = Formatter<T> | DataProviderFormatter<T>;

/** A formatter that only reads `row`, `cell` and `value`, so it is correct under both conventions; it is flagged as DataProvider-native. */
export declare type DualFormatter<T = any> = Formatter<T> & DataProviderFormatter<T>;
