import type { SlickDataProvider } from './dataProvider.interface.js';

export interface RowInfo {
  colIndex: number;
  length: number;
  maxLen: number;
  rowCount: number;
  startIndex: number;
  endIndex: number;
  valueArr: any[] | null;
  rowIndexArr?: number[];
  getRowVal: (i: any) => any;
  /** The grid's data provider, for autosize code that reads rows itself. */
  provider?: SlickDataProvider;
}