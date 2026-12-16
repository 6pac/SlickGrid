---
title: Pinning and sticky docking
---

# Pinning and sticky docking

::: tip v6
Version 6 replaces frozen panes with pinning and sticky docking (PR #1302). If you used `frozenColumn`, `frozenRow` or `frozenBottom`, see [Migrating from frozen panes (v5)](#migrating-from-frozen-panes-v5) below.
:::

SlickGrid renders one scrollable viewport with one canvas. Columns and rows can be *pinned*
(always docked at an edge) or *sticky* (docked only while normal scrolling would move them out
of view). Both are resolved by the same internal docking logic and rendered without extra
panes: every row is one DOM node with a left, centre and right cell region, pinned rows are
moved into a small overlay outside the scrolling canvas, and a grid that uses docking scrolls
horizontally through one dedicated scrollbar below the body.

## Permanent pinning

```ts
const options = {
  pinning: {
    columns: { left: 2, right: 1 },
    rows: { top: [0], bottom: ['summary'] },
  },
};
```

### Columns

- `pinning.columns.left` — a number is an inclusive zero-based boundary among the *visible*
  columns (`2` pins the first three visible columns). An array lists explicit columns.
- `pinning.columns.right` — a number is a count from the trailing edge of the visible columns
  (`1` pins the last visible column). An array lists explicit columns.
- Array entries are column **indexes** when numeric and column **ids** when strings. A numeric
  entry is never matched against a numeric column id. Arrays may be non-contiguous
  (`left: ['account', 'status']`).
- `Column.pinned: 'left' | 'right' | null` is the per-column form and is kept in sync with the
  option; `grid.setColumnPinning(columnId, side)` changes one column at runtime, records every
  pinned column by id so the pins follow their columns through a reorder, and
  `grid.getPinnedColumns(side?)` reads the current state.
- Pinning is validated: a request that pins every visible column, or whose pinned columns
  together would leave the centre band no width, is rejected and the previous state is kept.
  the shared `errorCallback` (default `alert`) receives the configured message
  (`invalidColumnPinning*Message`), and
  `skipPinningValidation: true` disables the check. Hiding a column through the Column Picker or
  Grid Menu runs the same validation. A colspan that would be split so that its pieces are no
  longer in left → centre → right order is rejected with `invalidColumnPinningSequenceMessage`.
- Columns are reordered within their band only; dragging a header never moves a column across
  a band. Changing a band is an explicit pinning operation.

### Rows

- `pinning.rows.top` / `pinning.rows.bottom` — arrays of row references, in one of three forms:

  | Reference | Meaning |
  |---|---|
  | `5` | row **index** 5 |
  | `'order-5'` | the row whose dataset id is `'order-5'` |
  | `{ id: 5 }` | the row whose dataset id is `5` |

  The object form exists so that a grid with numeric dataset ids can still pin by id: a bare
  number is always an index. Id references follow their row when the data is sorted or filtered;
  index references address whatever row currently occupies that position. Rows may be
  non-contiguous (`top: [0, 2, 4]`); the unpinned rows are laid out contiguously so no gaps
  appear.
- Pinned rows keep their place in the dataset and in the scroll height. Their slot collapses
  under the pinned band, so every scrolling row, including the add-new row, stays reachable.
- Permanent rows are always rendered in full; there is no budget for them (see
  `docking.minCenterRowCount` below).
- Rows are changed at runtime with `grid.setOptions({ pinning: { rows: { top: [...] } } })`. The
  `top`/`bottom` arrays are replaced, not merged. `setOptions({ pinning: undefined })` and
  `setOptions({ pinning: null })` both remove pinning entirely and return the grid to the plain
  layout.
- Index references do not survive a change in row count. A grid that pins "the last row" while
  filtering has to recompute the reference when the count changes, as
  `examples/example-pinning-columns-and-rows.html` does; otherwise the reference points past the
  end of the filtered set and the band disappears.
- In each band the permanent rows sit at the outer edge and active sticky rows stack inside them:
  a sticky row docked at the bottom sits **above** a permanently pinned bottom row, mirroring the
  top band, and carries `slick-row-pinned-bottom-edge`.

## Sticky docking

```ts
const columns = [
  { id: 'account', field: 'account', sticky: 'left' },
  { id: 'q1', field: 'q1', sticky: 'both' },
];
const options = {
  stickyRows: { top: ['subtotal'], bottom: ['total'], both: ['net'] },
};
```

- `Column.sticky`: `'left'` or `'right'` docks at that physical edge once scrolling would clip the
  column; `'both'` docks at the nearer edge; `true` means the leading edge (`left` in LTR, `right`
  in RTL). `grid.setColumnStickiness(columnId, value)` changes it at runtime. A permanently pinned
  column ignores its `sticky` flag: it can never be clipped, so it stays a plain pin.
- `stickyRows.top` docks a row when its natural position crosses the top edge, `bottom` when it
  crosses the bottom edge, `both` at the nearer edge. References follow the same index/id rule as
  pinned rows.
- Sticky membership is recomputed from the current scroll position (including direct jumps), so it
  is never serialized in grid state.
- Multiple sticky rows stack in dataset order inside the budget below; they do not push each
  other out.

### Budgets (`docking` option)

| Option | Default | Meaning |
|---|---|---|
| `maxColumnViewportWidthPercent` | 60 | Maximum share of the viewport width the left and right bands may occupy. Permanent pins count against it but always stay pinned; a sticky column docks only while it still fits. |
| `maxRowViewportHeightPercent` | 60 | Maximum share of the viewport height that *sticky* rows may occupy after permanent rows are deducted. |
| `overflowStrategy` | `'conveyor'` | When the budget is exhausted: `conveyor` keeps the most recently activated candidates, `clamp` keeps the earliest ones. A candidate larger than the remaining budget stays in normal flow. |
| `stickyActivationBuffer` | 2 | Activation buffer in pixels for sticky columns. Rows use the exact boundary. |
| `minCenterRowCount` | 3 | When permanent top/bottom rows would leave less than this many centre rows visible, the container grows (`min-height`) instead of shrinking the centre to nothing. `0` disables. |

### Sticky headers in auto-height grids

Set `autoHeight: { stickyHeader: true }` to grow the grid to fit its rows while keeping the top-header panel, pre-header, column headers and header row visible as the page or nearest scrolling ancestor scrolls. `autoHeight: true` retains the existing non-sticky behavior. Since the option also accepts an object, use a truthy check when reading it.

Sticky positioning is relative to the nearest ancestor with a scrolling mechanism. An ancestor with `overflow: auto` or `hidden` can therefore prevent the headers from sticking to the page if that ancestor is not the element being scrolled.

Use `--slick-sticky-header-top` to offset the stack below fixed page content and `--slick-sticky-header-z-index` to change its stacking order (default `7`):

```css
.slick-container {
  --slick-sticky-header-top: 56px;
}
```

See [the auto-height example](https://6pac.github.io/SlickGrid/examples/example11-autoheight.html).

## Rendering notes

- During pointer-driven column resizing, SlickGrid uses the latest movement per animation frame.
  It applies any pending movement before firing the resize completion events, so the final width
  reflects the last movement even when the pointer is released before the next frame.
- Colspans that cross a band boundary keep one logical host cell (formatters, selection,
  navigation) and render a continuation in each further band. Every piece is clipped to its own
  band, and each continuation carries a presentational copy of the host's content, offset by what
  the earlier bands already showed, so the content reads as one cell while nothing is painted over
  the band beside it. The copy is `aria-hidden`; assistive technology and the API see only the
  host. Full-width group rows are rendered as one viewport-wide cell.
- Row spans are supported; a spanning cell that starts in a pinned row stays in the overlay.
- Row Detail panels use a separate canvas overlay. They sit over the padding rows reserved
  below the parent, including shifts from pinned rows; a pinned parent's panel stays with its
  padding rows in the scrolling area rather than under the pinned band.
- Pinned separators are painted with inset shadows, not layout borders, so header and body widths
  stay aligned across themes. The active theme can override the `--slick-pinned-*` custom
  properties read by `_slick-docking.scss`.

## DOM and selectors

| Selector | Meaning |
|---|---|
| `.slick-vertical-scroller` | The element that owns vertical scrolling (always `.slick-viewport`). |
| `.slick-horizontal-scroller` | The element that owns horizontal scrolling: `.slick-viewport` on a plain grid, `.slick-docking-horizontal-scroller` when docking is configured. |
| `.slick-row > .slick-pinned-left-cells / .slick-scrolling-cells / .slick-pinned-right-cells` | The three cell regions of a row on a docking grid. |
| `.slick-header-columns-left / -center / -right` (and `slick-headerrow-columns-*`, `slick-footerrow-columns-*`) | Chrome regions on a docking grid. On a plain grid the roots keep the legacy `.slick-header-columns-left` class. |
| `.slick-docking-overlay` | The layer that holds pinned and active sticky rows. Created only when row docking is configured. |
| `.slick-row-pinned-top / -bottom`, `.slick-row-sticky`, `.slick-column-pinned-left / -right`, `.slick-column-sticky` | State classes on rows and header cells. |

When docking is configured, the header, header-row, footer-row, and optional top-header panels
reserve the body viewport's vertical-scrollbar strip with an opaque, pointer-transparent cover.
This prevents a horizontally transformed header fragment from painting into the top area above
the scrollbar in Chromium-based browsers.

`grid.getCellFromPoint(x, y)` takes canvas-relative coordinates and resolves them through the
rendered layout (bands, overlay rows, non-contiguous shifts), including rows that are not rendered.

## Right-to-left grids

Pinning and sticky docking work in a `rtl: true` grid; the grid applies `dir="rtl"` to its own
container before it lays anything out, so the page around it can stay left to right. The bands
are named for the reading order rather than for the screen, so the same configuration describes
both directions:

| Option | Left to right | Right to left |
|---|---|---|
| `columns.left` | pinned at the left edge | pinned at the **right** edge |
| `columns.right` | pinned at the right edge | pinned at the **left** edge |
| `sticky: true` | docks at the left edge | docks at the **right** edge |
| `sticky: 'left'` / `'right'` | that edge | the same band, mirrored |

In other words `left` is the leading band and `right` the trailing one; a grid does not need
different options for the two directions. The `slick-column-pinned-left` and
`slick-cell-pinned-left` classes follow the same rule, so a stylesheet that targets them keeps
working when the direction changes.

`getCellFromPoint(x, y)` takes x from the grid's top-left corner in both directions, which means
that in a right-to-left grid it counts back from the last column. A point over a docked band
resolves to the column drawn there, not to the column the natural layout would put underneath it.

## Migrating from frozen panes (v5)

| v5 | Now |
|---|---|
| `frozenColumn: N` | `pinning: { columns: { left: N } }` (same inclusive boundary, now counted over visible columns) |
| `frozenRow: N` | `pinning: { rows: { top: [0, …, N-1] } }` |
| `frozenRow: N, frozenBottom: true` | `pinning: { rows: { bottom: [len-N, …, len-1] } }` |
| `frozenRightViewportMinWidth` | removed; use `docking.maxColumnViewportWidthPercent` |
| `skipFreezeColumnValidation` | `skipPinningValidation` |
| `invalidColumnFreezePickerMessage/Callback`, `invalidColumnFreezeWidthMessage/Callback`, `throwWhenFrozenNotAllViewable` | `invalidColumnPinningPickerMessage`, `invalidColumnPinningWidthMessage`, and the shared `errorCallback` (no throwing variant) |
| `grid.getFrozenColumnId()`, `grid.getFrozenRowOffset()`, `grid.validateColumnFreezeWidth()`, `grid.validateSetColumnFreeze()` | `grid.getPinnedColumns()`, `grid.validateColumnPinning()`; row offsets are internal |
| `getCanvases()`, `getViewports()`, `getHeaderRow()`, `getFooterRow()` returning left/right pairs | One element each; the array-returning forms still return one entry |
| `.slick-pane-*`, `.slick-viewport-right`, `.slick-viewport-bottom`, `.grid-canvas-right`, `.grid-canvas-bottom`, `.slick-header-right` | Removed. Use the selectors in the table above. `slick-viewport-top slick-viewport-left` and `grid-canvas-top grid-canvas-left` remain on the single viewport/canvas. `.slick-header-columns-right`, `.slick-headerrow-columns-right` and `.slick-footerrow-columns-right` remain only as right-pinned band wrappers. |
| Column reorder across the frozen boundary | Not possible; pin/unpin explicitly |
| Grid State plugin `frozenColumn` | Not persisted; store `pinning` from `grid.getOptions()` |

`setColumns()` now returns a boolean. It validates the prospective pinning on a copy first, so a
rejected set leaves the caller's column definitions untouched and fires no `onBeforeSetColumns`;
it returns `false` in that case and `true` once the columns are applied.

The new `onHeaderKeyDown` event is typed `OnHeaderKeyDownEventArgs` and publishes `{ event, column, grid }`.

`getTopPanels()` returns the one top panel this layout has; v5 returned a left and a right panel.

Header, header-row, footer and cell events keep their argument shapes. `getGridPosition()` and
`getActiveCellPosition()` still return document-relative positions. `applyHtmlCode()`,
`validateAndEnforceOptions()` and the `set*Visibility(visible, animate)` signatures are unchanged
from v5. The protected `trigger()` became the public `triggerEvent()`; see the
[v6 migration guide](/migration/v6#subclasses-protected-members).

## Known limitations

- Sticky group headers (a header spanning several columns that itself stays visible) are not
  supported.
- There is no built-in Header Menu or Grid Menu command for pinning; an application adds its own
  menu command that calls `grid.setColumnPinning(columnId, side)`.

## Examples

In the repository's `examples/` folder:

- Columns: `example-pinning-columns.html`, `example-pinning-columns-large.html`,
  `example-pinning-columns-autoheight.html`, `example-pinning-columns-tabs.html`
- Columns and rows: `example-pinning-columns-and-rows.html`,
  `example-pinning-columns-and-rows-spreadsheet.html`, `example-pinning-rows.html`,
  `example-pinning-row-reordering.html`
- Column groups: `example-pinning-columns-and-column-group.html`,
  `example-pinning-columns-and-column-group-hidden-col.html`
- Sticky docking: `example-sticky-financial-report.html`
- Right to left: `example-pinning-rtl.html`
- Variable row height: `example-variable-row-height-pinning.html`

Unit coverage lives in `src/__tests__/slickGrid-pinning*.spec.ts` and `dockingController.spec.ts`.
Browser coverage for real layout lives in `cypress/e2e/*pinning*`, `*sticky*`, `quirk-pinning-*`,
`quirk-docking-*` and `example-colspan.cy.ts`.

Screen readers receive visible column positions in docking order, from the leading band through the scrolling columns to the trailing band. The positions update when sticky columns dock or undock.

## See also

- [Migrating to v6](/migration/v6)
- Reference: [`pinning`](/reference/grid#opt-pinning), [`stickyRows`](/reference/grid#opt-stickyRows),
  [`docking`](/reference/grid#opt-docking), [`skipPinningValidation`](/reference/grid#opt-skipPinningValidation),
  the column properties [`pinned`](/reference/column#col-pinned) and [`sticky`](/reference/column#col-sticky),
  and the methods [`setColumnPinning()`](/reference/grid#m-setColumnPinning),
  [`setColumnStickiness()`](/reference/grid#m-setColumnStickiness),
  [`getPinnedColumns()`](/reference/grid#m-getPinnedColumns) and
  [`validateColumnPinning()`](/reference/grid#m-validateColumnPinning).
