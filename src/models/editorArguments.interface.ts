import type { SlickDataView } from '../slick.dataview.js';
import type { SlickGrid } from '../slick.grid.js';
import type { Column, ElementPosition, GridOption, PositionMethod, SlickDataProvider } from './index.js';

export interface EditorArguments<TData = any, C extends Column<TData> = Column<TData>, O extends GridOption<C> = GridOption<C>> {
  /** Column Definition */
  column: Column;

  /** Column MetaData */
  columnMetaData: any;

  /** When it's a Composite Editor (that is when it's an Editor created by the Composite Editor Modal window) */
  compositeEditorOptions?: any;

  /** Editor HTML DOM element container */
  container: HTMLDivElement;

  /**
   * Data provider the editor reads and writes through in the DataProvider convention, at `rowIndex`.
   * The grid passes its own provider, except for an add-new row edit applied to a new item (a `DictProvider`
   * over that item answering at `rowIndex`); the composite editor passes its own.
   */
  dataProvider?: SlickDataProvider;

  /** Slick DataView */
  dataView?: SlickDataView;

  /** Event that was triggered */
  event: Event;

  /** Slick Grid object */
  grid: SlickGrid<TData, C, O>;

  /** Grid Position */
  gridPosition: ElementPosition;

  /** Item DataContext */
  item: any;

  /** Grid row being edited (the add-new row when it equals the data length). */
  rowIndex?: number;

  /** Editor Position  */
  position: PositionMethod | ElementPosition;

  // ---
  // Available Methods
  // ------------------

  /** Cancel changes callback method that will execute after user cancels an edit */
  cancelChanges: () => void;

  /** Commit changes callback method that will execute after user commits the changes */
  commitChanges: () => void;
}
