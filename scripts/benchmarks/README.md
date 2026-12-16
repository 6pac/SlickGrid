# Column drag resizing

From the repository root, run `npm run build` to generate the Alpine theme, then compare the
working tree with a baseline commit:

```sh
node scripts/benchmarks/column-resize.mjs refactor/cleanup-loc
```

The runner bundles `src/slick.grid.ts` and loads the baseline versions of the grid and interaction
files for the first fixture. Both fixtures use the current Alpine theme and dependencies. Set
`CHROME_PATH` if the executable has a different name than `google-chrome`.

To compare two running demos, pass two URLs and a resize handle selector. Use the same grid options,
data and viewport on both pages, and choose a visible LTR column with room to grow by 65 px.

```sh
node scripts/benchmarks/column-resize.mjs 'http://localhost:8080/grid.html' 'http://localhost:8081/grid.html' '.slick-header-column:nth-child(2) .slick-resizable-handle'
```

The runner verifies the final column width and reports raw samples and medians for five alternating
runs per build after warm-up at normal speed and with 3× CPU throttling. Layout count and style
recalculation come from Chrome's performance metrics. The live width updates count changes sampled
once per animation frame. Elapsed time includes the scripted pauses between the 120 mouse moves.
