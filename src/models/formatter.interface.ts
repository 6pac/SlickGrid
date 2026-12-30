import type { WidthBehaviourValue } from './autoSize.interface.js';
import type { Column, FormatterResultWithHtml, FormatterResultWithText } from './index.js';
import type { SlickGrid } from '../slick.grid.js';

export declare type Formatter<T = any> = {
  (row: number, cell: number, value: any, columnDef: Column<T>, dataContext: T, grid: SlickGrid): string | HTMLElement | DocumentFragment | FormatterResultWithHtml | FormatterResultWithText;

  /** the formatter only returns plain text, column autosizing can then measure it with a canvas (much faster) */
  ReturnsTextOnly?: boolean;

  /** how the width of the output relates to the cell value, tells the `ContentIntelligent` column autosizing which cells to measure */
  WidthBehaviour?: WidthBehaviourValue;
};
