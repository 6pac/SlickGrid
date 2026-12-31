# Change Log

All notable changes to this project will be documented in this file.
See [Conventional Commits](https://conventionalcommits.org) for commit guidelines.

# [6.2.0](https://github.com/6pac/SlickGrid/compare/6.1.1...6.2.0) (2026-12-31)

### Bug Fixes

* **core:** apply CSSStyleDeclaration formatter styles ([#1388](https://github.com/6pac/SlickGrid/issues/1388)) ([e8a2d8a](https://github.com/6pac/SlickGrid/commit/e8a2d8a314cee187fae9e171e11792e4234e69e3))
* **core:** close the editor when Enter commits the last row with autoEdit ([#1372](https://github.com/6pac/SlickGrid/issues/1372)) ([898e67f](https://github.com/6pac/SlickGrid/commit/898e67f25329b493c4fc9780639b1419d2f26a4e))
* **core:** correct the height and position of the rows in the container ([#1385](https://github.com/6pac/SlickGrid/issues/1385)) ([c811392](https://github.com/6pac/SlickGrid/commit/c811392c648d687e9ae0efaec5dc845e16d70110))
* **core:** keep the grid inside the padding of its container ([#1384](https://github.com/6pac/SlickGrid/issues/1384)) ([c967452](https://github.com/6pac/SlickGrid/commit/c967452fd270cbf89daddf8f9473d1905af89043))
* **core:** keep the sort state when onBeforeSort blocks a sort ([#1377](https://github.com/6pac/SlickGrid/issues/1377)) ([3db896e](https://github.com/6pac/SlickGrid/commit/3db896eade30ad319879e14e04b529894165045f))
* ignore whitespace-only cells in numeric group totals ([#1387](https://github.com/6pac/SlickGrid/issues/1387)) ([8e9cfdc](https://github.com/6pac/SlickGrid/commit/8e9cfdcbb52298e3a95464f57ad8e2027ea95b5d))
* **plugins:** make cancelEditOnDrag cancel the open edit again ([#1374](https://github.com/6pac/SlickGrid/issues/1374)) ([f4ffcb7](https://github.com/6pac/SlickGrid/commit/f4ffcb7fb4d1f379d585dde0b2759127a4717c9c))
* **plugins:** only focus the grid from the copy manager for multi-cell selections ([#1373](https://github.com/6pac/SlickGrid/issues/1373)) ([58097ca](https://github.com/6pac/SlickGrid/commit/58097caf94fd14b52f6a701bf871eb7e7f22fe6a))

### Features

* add an option to size the grid to its columns ([#1383](https://github.com/6pac/SlickGrid/issues/1383)) ([cb6a5eb](https://github.com/6pac/SlickGrid/commit/cb6a5eb27045a574b2be056df0569c889206bea0))
* add editorAllow to decide cell by cell whether the editor can open ([#1378](https://github.com/6pac/SlickGrid/issues/1378)) ([fdda584](https://github.com/6pac/SlickGrid/commit/fdda58481e5f5f74bc13d5130c457e3fc1194240))
* add options to autosize the columns on init and on resize ([#1381](https://github.com/6pac/SlickGrid/issues/1381)) ([43677a8](https://github.com/6pac/SlickGrid/commit/43677a8bcdfa0e60e4047cbf9b2f89d901444832))
* **core:** add disableHeaderSort() to turn header sorting off and on ([#1376](https://github.com/6pac/SlickGrid/issues/1376)) ([831d611](https://github.com/6pac/SlickGrid/commit/831d611138d5ec3e79cfe4ad4a2976e68381a7bf))
* **core:** let formatters return an inline style for the cell ([#1375](https://github.com/6pac/SlickGrid/issues/1375)) ([eced3c5](https://github.com/6pac/SlickGrid/commit/eced3c58ed5336618089432acb954f1121882ce3))
* tell a click from a key press in the selection events ([#1379](https://github.com/6pac/SlickGrid/issues/1379)) ([b4dafe3](https://github.com/6pac/SlickGrid/commit/b4dafe30b2a412967efb7d5e338490ed5037826e))
* trim autosize outliers and let formatters declare their width ([#1382](https://github.com/6pac/SlickGrid/issues/1382)) ([d312c75](https://github.com/6pac/SlickGrid/commit/d312c75dc5dc20e5ce4ca2bbc7837a9873f8fbe9))

## [6.1.1](https://github.com/6pac/SlickGrid/compare/6.1.0...6.1.1) (2026-12-23)

### Bug Fixes

* improve grid keyboard and screen reader accessibility ([#1360](https://github.com/6pac/SlickGrid/issues/1360)) ([09be7f5](https://github.com/6pac/SlickGrid/commit/09be7f5fad08f2b9804eeb0a3f2ec99ad499fcba))
* **plugins:** pass the grid row to selectableOverride on selection change ([#1353](https://github.com/6pac/SlickGrid/issues/1353)) ([b992f10](https://github.com/6pac/SlickGrid/commit/b992f10e02a2ff295e2cc51e06d9db42885f5ee4))
* restore column dragging and clipboard behavior ([#1368](https://github.com/6pac/SlickGrid/issues/1368)) ([c1d2fe8](https://github.com/6pac/SlickGrid/commit/c1d2fe8f8fc11a63c6a90790475a4d8d97fcb062))
* support header grouping in Shadow DOM and position the drag ghost ([#1369](https://github.com/6pac/SlickGrid/issues/1369)) ([e1a1bcf](https://github.com/6pac/SlickGrid/commit/e1a1bcf831c570b8ae2fafdc3f7d0b077835a3cb))

### Performance Improvements

* **core:** improve column resize responsiveness during dragging ([#1363](https://github.com/6pac/SlickGrid/issues/1363)) ([89c2ac5](https://github.com/6pac/SlickGrid/commit/89c2ac5f8316b4484a1fce5716b8b919d2d0ccb9))
* reduce header layout and add horizontal render buffer ([#1367](https://github.com/6pac/SlickGrid/issues/1367)) ([c2bc15b](https://github.com/6pac/SlickGrid/commit/c2bc15bb79a64d81a01cb3e1bb1d21029e0022c0))

# [6.1.0](https://github.com/6pac/SlickGrid/compare/6.0.0...6.1.0) (2026-12-10)

### Bug Fixes

* move v6 migration guide to Migration guides and fix examples ([#1348](https://github.com/6pac/SlickGrid/issues/1348)) ([2d92685](https://github.com/6pac/SlickGrid/commit/2d92685f54e1fcd9741337ac257266fd70f62a09))

### Features

* **common:** add sticky headers to `autoHeight` grids ([#1351](https://github.com/6pac/SlickGrid/issues/1351)) ([86d287b](https://github.com/6pac/SlickGrid/commit/86d287b77d67c9eab50159f95b464379569ddb96))

### Performance Improvements

* reuse rowspan hosts during vertical scrolling ([#1349](https://github.com/6pac/SlickGrid/issues/1349)) ([523891c](https://github.com/6pac/SlickGrid/commit/523891c29cd8fb74b881653b5576b3dc9416a1b0))
* avoid unecessary getDataItem calls inside getCellValue ([#1356](https://github.com/6pac/SlickGrid/pull/1356)) ([10b9943](10b9943c1d5641c9a136f4030a68bd2d0f1dae63))

# [6.0.0](https://github.com/6pac/SlickGrid/compare/5.20.2...6.0.0) (2026-11-10)

* feat(grid)!: sample 200 autosize rows by default and type autosize modes (#1328) ([2293efc](https://github.com/6pac/SlickGrid/commit/2293efcdd04f6c3d4465ad126f54de3dcadb672f)), closes [#1328](https://github.com/6pac/SlickGrid/issues/1328)
* refactor!: remove the SortableJS dependency entirely (#1244), closes [#1244](https://github.com/6pac/SlickGrid/issues/1244) [ghiscoding/slickgrid-universal#2634](https://github.com/ghiscoding/slickgrid-universal/issues/2634)
* feat!: replace decoy-textarea clipboard handling with the async Clipboard API (#1270) ([5720d08](https://github.com/6pac/SlickGrid/commit/5720d082abeba3f8d4e5f1b7f6adbf7c87ab1de6)), closes [#1270](https://github.com/6pac/SlickGrid/issues/1270)

### Bug Fixes

* **alpine:** keep resize handle separator thin ([#1340](https://github.com/6pac/SlickGrid/issues/1340)) ([2c604ce](https://github.com/6pac/SlickGrid/commit/2c604ce9f58211e8ebfa38aa7a4b51721192ef37))
* **build:** point package entry points at the ESM build ([#1343](https://github.com/6pac/SlickGrid/issues/1343)) ([0b8b163](https://github.com/6pac/SlickGrid/commit/0b8b1632b8d6ee2d198497970ac96ea01a63b005)), closes [#1310](https://github.com/6pac/SlickGrid/issues/1310)
* **build:** require Node versions that support require(esm) ([#1344](https://github.com/6pac/SlickGrid/issues/1344)) ([b72d781](https://github.com/6pac/SlickGrid/commit/b72d78141392ba1068d46a7e37b581fbb4c995ed))
* **core:** let SlickEvent.unsubscribe() remove every handler ([#1345](https://github.com/6pac/SlickGrid/issues/1345)) ([fe26f4c](https://github.com/6pac/SlickGrid/commit/fe26f4cffe108df132f487c5211f9ceec6a0c819))
* **core:** prevent hidden columns from rendering in group totals rows ([#1321](https://github.com/6pac/SlickGrid/issues/1321)) ([4528333](https://github.com/6pac/SlickGrid/commit/4528333381e2ed1bdef00bfd631d1765f9193be3))
* editor, menu, checkbox column and tooltip bugs found by coverage ([#1347](https://github.com/6pac/SlickGrid/issues/1347)) ([51bc59a](https://github.com/6pac/SlickGrid/commit/51bc59a0e025c0fef90020ef2e0b727c939e1021)), closes [#1338](https://github.com/6pac/SlickGrid/issues/1338)
* **examples:** use the current Grid Menu command options in the pinning examples ([96666c4](https://github.com/6pac/SlickGrid/commit/96666c4f5a3574706f56d474483ce27308314788))
* **grid:** correct autosize measurement for single columns, filter modes and supplied types ([#1309](https://github.com/6pac/SlickGrid/issues/1309)) ([d7cb0d6](https://github.com/6pac/SlickGrid/commit/d7cb0d6a3e327f6ed05706b0a5c0ea8560633ebd))
* **gridmenu:** fit the icon in the menu slot, keep the resize-handle hover box stable and make the trailing-handle test deterministic ([2f99987](https://github.com/6pac/SlickGrid/commit/2f99987449925726786e9c4115c8e289eb0dce30))
* **grid:** render the visible columns of wide right-to-left grids ([#1333](https://github.com/6pac/SlickGrid/issues/1333)) ([2d03479](https://github.com/6pac/SlickGrid/commit/2d03479cfb91304221785b82b30eff5ca8cc8a0b))
* really unsubscribe plugin and control handlers on destroy ([#1346](https://github.com/6pac/SlickGrid/issues/1346)) ([ce83876](https://github.com/6pac/SlickGrid/commit/ce8387632c2769b81ef02c8cf676ea70de736d33))
* **rowdetail:** keep the 13px line-height for every top-level element of a detail template ([7e4bb60](https://github.com/6pac/SlickGrid/commit/7e4bb6043d94f3625dd6ee57e28b682c78be2d41))
* **selection:** preserve active cell when selecting all cells ([#1308](https://github.com/6pac/SlickGrid/issues/1308)) ([bb29805](https://github.com/6pac/SlickGrid/commit/bb2980587007f66119ce0ef52be41034a7cd86ec))

### Features

* **pinning:** unify validation error callbacks ([#1318](https://github.com/6pac/SlickGrid/issues/1318)) ([892349e](https://github.com/6pac/SlickGrid/commit/892349eda28055a7208ceab559646e1874f05829))
* rename trigger fn to `triggerEvent()` and make it public ([#1315](https://github.com/6pac/SlickGrid/issues/1315)) ([fcaa7d0](https://github.com/6pac/SlickGrid/commit/fcaa7d0a0e5eda4db288a3f8e7514b4a4b5c42f2))

### BREAKING CHANGES

* CellExternalCopyManager now copies via
  navigator.clipboard.writeText and pastes via navigator.clipboard.readText
  (secure context required). The bodyElement and clipboardPasteDelay options
  are removed, _decodeTabularData takes the clipboard text instead of a
  textarea, and paste completes asynchronously. New clipboardWriteOverride /
  clipboardReadOverride plugin options replace the transport where the
  Clipboard API is unavailable. The row split in _decodeTabularData now
  treats CRLF as one delimiter (the decoy textarea normalized CRLF away;
  readText does not).
* ContentIntelligent number and string columns used to read
  every row and now read the first 200. Content columns using the default
  count read 200 rows instead of 100.
* SortableJS is no longer used nor required. Consumers who load
  SlickGrid via script tags can remove their SortableJS `<script>` include; the
  `window.Sortable` global is no longer read. Column reordering now requires
  `slick.interactions.js` to be loaded (it already was in every example). The
  `SlickDraggableGrouping.getSetupColumnReorder()` return shape changed in the
  previous commit as part of the same effort.
* TypeScript rejects misspelt autosize modes, and a value
  held in a plain string variable needs a type assertion such as
  `value as ColAutosizeModeValue`. No runtime change.

## [5.20.2](https://github.com/6pac/SlickGrid/compare/5.20.1...5.20.2) (2026-09-17)

### Bug Fixes

* **core:** remove capture scroll listeners on grid destroy ([#1303](https://github.com/6pac/SlickGrid/issues/1303)) ([11d3a7c](https://github.com/6pac/SlickGrid/commit/11d3a7c80431d0c680c2d90df4575a375769838b))

## [5.20.1](https://github.com/6pac/SlickGrid/compare/5.20.0...5.20.1) (2026-09-15)

### Bug Fixes

* **grid:** support multiple CSS classes in cell style updates ([#1298](https://github.com/6pac/SlickGrid/issues/1298)) ([f96dad3](https://github.com/6pac/SlickGrid/commit/f96dad3e03e41c85b2fe3bb6ee2d59d337bdc0c2))
* support RTL column reordering ([#1294](https://github.com/6pac/SlickGrid/issues/1294)) ([a4dea00](https://github.com/6pac/SlickGrid/commit/a4dea00cc27b8cf1b83e848c7a3f36360294898f))

### Performance Improvements

* **common:** improve Select All row selections toggling on large dataset by 9x faster ([#1295](https://github.com/6pac/SlickGrid/issues/1295)) ([4b62a6b](https://github.com/6pac/SlickGrid/commit/4b62a6b26fd10e63e34234aa6643986dd6110161))

# [5.20.0](https://github.com/6pac/SlickGrid/compare/5.19.0...5.20.0) (2026-09-02)

### Bug Fixes

* **common:** handle dynamic scroll ancestors and cell CSS overlays ([#1279](https://github.com/6pac/SlickGrid/issues/1279)) ([4dade5c](https://github.com/6pac/SlickGrid/commit/4dade5c3f630238981770d7bacc3aa298f25486d))
* **common:** make SlickDataView filtering CSP-safe by default ([#1285](https://github.com/6pac/SlickGrid/issues/1285)) ([d04b252](https://github.com/6pac/SlickGrid/commit/d04b252cbc9b076ae27d2deb0b41406fcddf4ff5))
* **interactions:** ignore secondary-button cell range drags ([#1288](https://github.com/6pac/SlickGrid/issues/1288)) ([9a87c18](https://github.com/6pac/SlickGrid/commit/9a87c18314563560183f2b14838c5b625e0965e9))
* **security:** harden dynamic object maps against prototype pollution ([#1283](https://github.com/6pac/SlickGrid/issues/1283)) ([1a04cdb](https://github.com/6pac/SlickGrid/commit/1a04cdbdf7f9f0d704f79c394fec7317fabe76af))
* **selection:** allow drag handle to shrink cell selection ([#1277](https://github.com/6pac/SlickGrid/issues/1277)) ([439b6cf](https://github.com/6pac/SlickGrid/commit/439b6cf8d4213f91c23ce3d0b78e2474dc415000))
* **selection:** support Shift-click cell range selection ([#1290](https://github.com/6pac/SlickGrid/issues/1290)) ([c41a062](https://github.com/6pac/SlickGrid/commit/c41a0626aeb41299ef92a91217d9ab155f89f41e))
* **slickgrid:** prevent native wheel drift with frozen columns ([#1281](https://github.com/6pac/SlickGrid/issues/1281)) ([b99f79d](https://github.com/6pac/SlickGrid/commit/b99f79d7343341846b4de67084babb87406322f3))

### Features

* add autoHeaderHeight option for multi-line column headers ([#1282](https://github.com/6pac/SlickGrid/issues/1282)) ([e1a2d06](https://github.com/6pac/SlickGrid/commit/e1a2d067041277f5046aa395fe5da3112c397fc5))
* add configurable cell selection drag handle visibility ([#1284](https://github.com/6pac/SlickGrid/issues/1284)) ([4559db9](https://github.com/6pac/SlickGrid/commit/4559db93c5356839ac6e057cde02c59e767b2a18))
* **grid:** add auto-scroll while resizing columns ([#1289](https://github.com/6pac/SlickGrid/issues/1289)) ([171de39](https://github.com/6pac/SlickGrid/commit/171de3989fec8bc7732beea4fa1dccba14f524d0))
* **grid:** improve column reorder auto-scroll ([#1286](https://github.com/6pac/SlickGrid/issues/1286)) ([a595cfb](https://github.com/6pac/SlickGrid/commit/a595cfb8422690a96bb6e8fd02e37928b8c3fb78))
* **selection:** support multi-range selection with drag previews ([#1287](https://github.com/6pac/SlickGrid/issues/1287)) ([9ef0df8](https://github.com/6pac/SlickGrid/commit/9ef0df8e7570dfa95e100e92dd98eafb1d33f8fc))

### Performance Improvements

* **common:** skip off-screen columns during cell rendering ([#1280](https://github.com/6pac/SlickGrid/issues/1280)) ([168ec0f](https://github.com/6pac/SlickGrid/commit/168ec0f20195f9ce17fa90db72aefbe6e446ea77))
* **slickgrid:** stabilize paged scrolling edges and clarify paging path ([#1278](https://github.com/6pac/SlickGrid/issues/1278)) ([3b73414](https://github.com/6pac/SlickGrid/commit/3b73414bb768c8323252fad2d398405e92e16d74))

# [5.19.0](https://github.com/6pac/SlickGrid/compare/5.18.6...5.19.0) (2026-08-11)

### Bug Fixes

* 'getColContentSize' for single row with 0 as value ([#1222](https://github.com/6pac/SlickGrid/issues/1222)) ([dc17328](https://github.com/6pac/SlickGrid/commit/dc173281d051bade5f5db47cf72825c7da824d3e))
* align frozen-band cell-cleanup ranges with the (inclusive) render ranges ([#1259](https://github.com/6pac/SlickGrid/issues/1259)) ([b878c6b](https://github.com/6pac/SlickGrid/commit/b878c6b9780c555c59ea52248142f91b70a3a5f5))
* autosize never measured autoSize.colValueArray ([#934](https://github.com/6pac/SlickGrid/issues/934)) ([#1273](https://github.com/6pac/SlickGrid/issues/1273)) ([10e2e0a](https://github.com/6pac/SlickGrid/commit/10e2e0aca0e69a220c1fb402860fea1ccb64b888))
* canonicalize the frozen-row boundary across all comparison sites ([#1268](https://github.com/6pac/SlickGrid/issues/1268)) ([bd2b6b6](https://github.com/6pac/SlickGrid/commit/bd2b6b6292ce4d69412ed0bcd10db200448418a4))
* CellExternalCopyManager shouldn't throw when out of bound ([#1226](https://github.com/6pac/SlickGrid/issues/1226)) ([0f09f11](https://github.com/6pac/SlickGrid/commit/0f09f11714bc2fd9d96db4e1cfa24b1974640435))
* **core:** compute scrollTo page before deriving the paging offset ([#1231](https://github.com/6pac/SlickGrid/issues/1231)) ([1a7fcc5](https://github.com/6pac/SlickGrid/commit/1a7fcc5fb205eab3580e7291a3fa38c105cffa4f))
* **core:** probe positioned-child limit in getMaxSupportedCssHeight ([#1232](https://github.com/6pac/SlickGrid/issues/1232)) ([dddaed4](https://github.com/6pac/SlickGrid/commit/dddaed4e12e0baeabb1d833411d16d02bfdb4523))
* **core:** small type casting fix to value passed to `applyHtmlCode()` ([#1248](https://github.com/6pac/SlickGrid/issues/1248)) ([0b41d59](https://github.com/6pac/SlickGrid/commit/0b41d5923b1da61c3e5442b528807257f3328270))
* decode clipboard paste on delivery instead of a fixed delay ([#1261](https://github.com/6pac/SlickGrid/issues/1261)) ([20fc9a8](https://github.com/6pac/SlickGrid/commit/20fc9a8b02d438c352745130f5a0210d0c4abcec))
* **examples:** deterministic seeded data in checkbox-header-row example ([#1246](https://github.com/6pac/SlickGrid/issues/1246)) ([f015e96](https://github.com/6pac/SlickGrid/commit/f015e96bdd535b87cc660d6c08c62aee11aaf64e))
* footer-row lifecycle - construction crash, inconsistent getFooterRow, double onFooterRowCellRendered ([#1256](https://github.com/6pac/SlickGrid/issues/1256)) ([2dc065c](https://github.com/6pac/SlickGrid/commit/2dc065cd5a4adbdbe1c00b0d34f3473e5aea0c16))
* fractional grid height leaves the bottom rows unrendered ([#1262](https://github.com/6pac/SlickGrid/issues/1262)) ([#1263](https://github.com/6pac/SlickGrid/issues/1263)) ([a9c261c](https://github.com/6pac/SlickGrid/commit/a9c261c1535392de390894f22a0da9231745d351))
* frozen-bottom grids never clean up off-screen row cells ([#1255](https://github.com/6pac/SlickGrid/issues/1255)) ([214dcf1](https://github.com/6pac/SlickGrid/commit/214dcf1a50f9498b2f9b07a5c7b0cb0900ace4b9))
* frozen-bottom hit testing resolves the wrong row when data is shorter than the viewport ([#1258](https://github.com/6pac/SlickGrid/issues/1258)) ([6d39e14](https://github.com/6pac/SlickGrid/commit/6d39e14bae3ba79928692f8e54d6174fcde0a0e2))
* route off-viewport alwaysRenderColumn cells to their own column band ([#1267](https://github.com/6pac/SlickGrid/issues/1267)) ([306e972](https://github.com/6pac/SlickGrid/commit/306e9721d5fca7af6197e59fef52e898808611cc))
* treat frozenRow: 0 as no freeze (input clamp) ([#1266](https://github.com/6pac/SlickGrid/issues/1266)) ([d61fc56](https://github.com/6pac/SlickGrid/commit/d61fc56436721e387c302683f48d7cd3153f8a97))
* updateRowPositions leaves right-pane row fragments at stale positions ([#1257](https://github.com/6pac/SlickGrid/issues/1257)) ([f254ac8](https://github.com/6pac/SlickGrid/commit/f254ac81499e12b382ba0dc27f936d31c67e6bd1))

### Features

* add core RTL support for headers and column resizing ([#1271](https://github.com/6pac/SlickGrid/issues/1271)) ([7b2e337](https://github.com/6pac/SlickGrid/commit/7b2e337138de14578ec9db6f1e81a6512f433478))
* build the footer row lazily when createFooterRow is enabled at runtime ([#1269](https://github.com/6pac/SlickGrid/issues/1269)) ([a73d083](https://github.com/6pac/SlickGrid/commit/a73d083235b43dc0514f6e0744cf29c55824ca42))
* **core:** add variable row height support via rowHeightProvider ([#1235](https://github.com/6pac/SlickGrid/issues/1235)) ([c49ab66](https://github.com/6pac/SlickGrid/commit/c49ab662a54d65e07834842ee4c0257d77aaa39b))

### Performance Improvements

* Enhance performance content size calculation, fixes [#1223](https://github.com/6pac/SlickGrid/issues/1223) ([#1224](https://github.com/6pac/SlickGrid/issues/1224)) ([9de774b](https://github.com/6pac/SlickGrid/commit/9de774b01630a3cfa2966c1aefd9cff111e95af4)), closes [#2](https://github.com/6pac/SlickGrid/issues/2)

## [5.18.6](https://github.com/6pac/SlickGrid/compare/5.18.5...5.18.6) (2026-05-17)

### Bug Fixes

expose width threshold for treat as locked, fixes ([#1209](https://github.com/6pac/SlickGrid/issues/1209)) ([75f2237](https://github.com/6pac/SlickGrid/pull/1210/commits/75f2237de2eacf11181319e89445a0429a1cc5a6))

## [5.18.5](https://github.com/6pac/SlickGrid/compare/5.18.4...5.18.5) (2026-05-08)

### Bug Fixes

* enable momentum scrolling on iOS to prevent scroll interruption at horizontal boundaries ([#1198](https://github.com/6pac/SlickGrid/issues/1198)) ([99e330e](https://github.com/6pac/SlickGrid/commit/99e330e3d68cbefaf292306c56d4ffb9ac7211d2))
* Group totals formatter missing column context ([#1202](https://github.com/6pac/SlickGrid/issues/1202)) ([cf2dbe6](https://github.com/6pac/SlickGrid/commit/cf2dbe6a425c1730e0cda6dfcd0245fa03dfbe33))
* respect multiSelect option in checkbox selection ([#1203](https://github.com/6pac/SlickGrid/issues/1203)) ([1227b71](https://github.com/6pac/SlickGrid/commit/1227b71172fb81ec88251736ffb7eadfca6bec25))
* restore individual cell values on undo for multi-cell paste ([#1199](https://github.com/6pac/SlickGrid/issues/1199)) ([9aa520c](https://github.com/6pac/SlickGrid/commit/9aa520cb57c1ae461514a413ad128b2382275ed2))
* use dataItemColumnValueExtractor for grouping with nested objects ([#1200](https://github.com/6pac/SlickGrid/issues/1200)) ([a0d1d01](https://github.com/6pac/SlickGrid/commit/a0d1d01846860cc29b4bdbfa47ed836a34991e6e))
* use numeric sort in deleteItems to prevent data loss, fixes [#1178](https://github.com/6pac/SlickGrid/issues/1178) ([#1204](https://github.com/6pac/SlickGrid/issues/1204)) ([43066f4](https://github.com/6pac/SlickGrid/commit/43066f4526fed57107b31042f120aa6d44118665))

## [5.18.4](https://github.com/6pac/SlickGrid/compare/5.18.3...5.18.4) (2026-05-05)

### Bug Fixes

crash shadow root with FCV in autosize mode ([#1197](https://github.com/6pac/SlickGrid/issues/1197)) [fff47a5](fff47a519757661d6afb58890f1119a110fe79c7), closes [#1196](https://github.com/6pac/SlickGrid/issues/1196)

## [5.18.3](https://github.com/6pac/SlickGrid/compare/5.18.2...5.18.3) (2026-03-22)

### Bug Fixes

* exception raised when dragging from an editor inside a draggable row ([#1181](https://github.com/6pac/SlickGrid/issues/1181)) ([ab16763](https://github.com/6pac/SlickGrid/commit/ab1676303eb39c417688c4cad5edd96530293529)), closes [#1158](https://github.com/6pac/SlickGrid/issues/1158) [#1163](https://github.com/6pac/SlickGrid/issues/1163)

## [5.18.2](https://github.com/6pac/SlickGrid/compare/5.18.1...5.18.2) (2026-01-23)

### Bug Fixes

* only assign CellRangeSelector when Hybrid has `dragToSelect` set ([#1174](https://github.com/6pac/SlickGrid/issues/1174)) ([e8f6197](https://github.com/6pac/SlickGrid/commit/e8f61974787147f16c624307108976973244b2d3))

## [5.18.1](https://github.com/6pac/SlickGrid/compare/5.18.0...5.18.1) (2026-01-20)

### Bug Fixes

* double-clicking a checkmark icon should keep current cell selection ([#1172](https://github.com/6pac/SlickGrid/issues/1172)) ([138d298](https://github.com/6pac/SlickGrid/commit/138d298dcf2a50706058c6b589d001b28692dd68))
* HeaderMenu/ColumnPicker hiding column need re-render Header Groups ([#1167](https://github.com/6pac/SlickGrid/issues/1167)) ([8412011](https://github.com/6pac/SlickGrid/commit/841201111186170caf21124f7532e18e551729ad))
* HybridSelectionModelOption should all be optional ([#1173](https://github.com/6pac/SlickGrid/issues/1173)) ([5889639](https://github.com/6pac/SlickGrid/commit/5889639dadcb21fc6483f05db4754b21e98354e9))

### Features

* Master/Detail grids, allow single row click w/o checkbox column ([43e31fa](https://github.com/6pac/SlickGrid/commit/43e31fa319991f01bafe22256e677e393e7a4e65))

# [5.18.0](https://github.com/6pac/SlickGrid/compare/5.17.2...5.18.0) (2025-11-21)

### Bug Fixes

* only show Cell Selection drag handle w/using mixed/cell selection ([#1164](https://github.com/6pac/SlickGrid/issues/1164)) ([aa63977](https://github.com/6pac/SlickGrid/commit/aa63977180f8cd32b810f277c4cbac7be1b13701))
* unable to drag row when the cell formatter renders html elements ([#1163](https://github.com/6pac/SlickGrid/issues/1163)) ([8dd7fdf](https://github.com/6pac/SlickGrid/commit/8dd7fdf4f5c4230c93a5bfd60c8c65c3bf44b7f5))

### Features

* add new `autoEditByKeypress` to open editor by typing a char ([#1162](https://github.com/6pac/SlickGrid/issues/1162)) ([ff812c7](https://github.com/6pac/SlickGrid/commit/ff812c733c380727ae2ed793cb7d4086ccdf99de))

## [5.17.2](https://github.com/6pac/SlickGrid/compare/5.17.1...5.17.2) (2025-11-14)

### Bug Fixes

* text selection in grid cells ([#1159](https://github.com/6pac/SlickGrid/issues/1159)) ([a2398aa](https://github.com/6pac/SlickGrid/commit/a2398aaa29578db6140d55c2dcda7d9d118d1df0))

### Features

* add new Cell/Row override to Hybrid Selection Model ([#1160](https://github.com/6pac/SlickGrid/issues/1160)) ([5c4111c](https://github.com/6pac/SlickGrid/commit/5c4111c5e6801e596224f2ff60094aaad0fed11a))

## [5.17.1](https://github.com/6pac/SlickGrid/compare/5.17.0...5.17.1) (2025-11-01)

### Bug Fixes

* column cannot be resized when not orderable ([#1155](https://github.com/6pac/SlickGrid/issues/1155)) ([65d42f7](https://github.com/6pac/SlickGrid/commit/65d42f75337f02c466737b5c8c3a30e5c59bca44))
* hybrid selection model to handle case when the selectedCell is none ([#1158](https://github.com/6pac/SlickGrid/issues/1158)) ([213e61a](https://github.com/6pac/SlickGrid/commit/213e61a2e65e05f403c4a5c6bea2ab64da5b1680))
* new Hybrid Selection Model not working as ESM ([#1156](https://github.com/6pac/SlickGrid/issues/1156)) ([89a5756](https://github.com/6pac/SlickGrid/commit/89a57567587840994984e792b7c0ac9484e30d55))

# [5.17.0](https://github.com/6pac/SlickGrid/compare/5.15.5...5.17.0) (2025-10-28)

### Features

* Drag-Fill capability and Hybrid SelectionModel plugin ([#1143](https://github.com/6pac/SlickGrid/issues/1143)) ([0bd9277](https://github.com/6pac/SlickGrid/commit/0bd9277cbe4ee809614f451f46406cb1134da646))

### Bug Fixes

* auto-scroll outside the viewport should stop Row Move dragging ([#1138](https://github.com/6pac/SlickGrid/issues/1138)) ([1296a40](https://github.com/6pac/SlickGrid/commit/1296a40e3152601fea7c8646e01a169281246fd5))
* Bug Fix Pre-edit Click mode (PreClick) and create example ([#1150](https://github.com/6pac/SlickGrid/issues/1150)) ([a8415a0](https://github.com/6pac/SlickGrid/commit/a8415a0d99bfa02730ef1b508141c06868b7160b))
* column freeze + reorder same order could cause columns misalignment ([#1141](https://github.com/6pac/SlickGrid/issues/1141)) ([9d523f5](https://github.com/6pac/SlickGrid/commit/9d523f5bf04bbf1eddb24bf0fbb135c24aa55619))
* column header reorder should keep scroll position even frozen grid ([#1148](https://github.com/6pac/SlickGrid/issues/1148)) ([3177551](https://github.com/6pac/SlickGrid/commit/317755158167a2f1ee06f7bdce5eaaaac732ce09))
* show an alert to user when trying to freeze wider than viewport ([#1142](https://github.com/6pac/SlickGrid/issues/1142)) ([9e85fa6](https://github.com/6pac/SlickGrid/commit/9e85fa6ae6c65c053e7a1c0834539cb3a535c2ef))
* small fix in Row Detail plugin to make it work with Grouping ([#1145](https://github.com/6pac/SlickGrid/issues/1145)) ([f24ac05](https://github.com/6pac/SlickGrid/commit/f24ac05bbb1b5f6944cda8fd86d97272c14c7d6b))
* validate allowed frozen column & alert when invalid ([#1147](https://github.com/6pac/SlickGrid/issues/1147)) ([e39304a](https://github.com/6pac/SlickGrid/commit/e39304af49266ea11c98ad1e9750c2c061b23255))

## [5.15.5](https://github.com/6pac/SlickGrid/compare/5.15.4...5.15.5) (2025-07-05)

### Bug Fixes

* remove API key from slick.remotemodel.ts ([ffbe0cf](https://github.com/6pac/SlickGrid/commit/ffbe0cf863792810961e66a7c01aeca79872dd3b))
* change to stopPropagation to avoid browser scrolling ([#1134](https://github.com/6pac/SlickGrid/issues/1134)) ([82f89f3](https://github.com/6pac/SlickGrid/commit/82f89f387d9c5fef84ad1589899686f3ca231470))
* only toggle title and data-slick-tooltip if value is defined ([#1135](https://github.com/6pac/SlickGrid/issues/1135)) ([314edd0](https://github.com/6pac/SlickGrid/commit/314edd0d4da81e4bcf0a82f058901982567cf367))
* use setTimeout instead of queueMicrotask for cross-compatibility ([#1136](https://github.com/6pac/SlickGrid/issues/1136)) ([8e13141](https://github.com/6pac/SlickGrid/commit/8e131417f3addeb9105563fe143b2afc002e189c))

## [5.15.4](https://github.com/6pac/SlickGrid/compare/5.15.3...5.15.4) (2025-06-01)

### Bug Fixes

* **core:** small UI regression causing column width to be smaller ([#1126](https://github.com/6pac/SlickGrid/issues/1126)) ([899f2d6](https://github.com/6pac/SlickGrid/commit/899f2d627220ce8c42bf223601cefd970a574597))

* **core:** the `editActiveCell()` first `editor` arg should be optional ([#1128](https://github.com/6pac/SlickGrid/issues/1128)) ([4f34024](https://github.com/6pac/SlickGrid/commit/4f34024caa970e5f7a504a130cbf3f79793feb28))

## [5.15.3](https://github.com/6pac/SlickGrid/compare/5.15.2...5.15.3) (2025-05-09)

### Bug Fixes

* autoHeight should add preHeader height when enabled, fixes [#1122](https://github.com/6pac/SlickGrid/issues/1122) ([#1123](https://github.com/6pac/SlickGrid/issues/1123)) ([c8f6c27](https://github.com/6pac/SlickGrid/commit/c8f6c27de80eb218dd1d1458cd4c6dc26fdbdcdb))

* incorrect grid container box size calculation border not showing ([#1124](https://github.com/6pac/SlickGrid/issues/1124)) ([699e337](https://github.com/6pac/SlickGrid/commit/699e3370c9488bc6157e855617857dc0941c4a13))

## [5.15.2](https://github.com/6pac/SlickGrid/compare/5.15.1...5.15.2) (2025-04-05)

### Bug Fixes

* Select All checkbox shouldn't disappear w/column toggle, fix [#1119](https://github.com/6pac/SlickGrid/issues/1119) ([#1120](https://github.com/6pac/SlickGrid/issues/1120)) ([23a9557](https://github.com/6pac/SlickGrid/commit/23a955737df6bf007821ca8d9e45dd0d357ce839))

* shift + a should not select all cells upwards ([#1118](https://github.com/6pac/SlickGrid/issues/1118)) ([d7ae402](https://github.com/6pac/SlickGrid/commit/d7ae40228415f1210c5ec06fbbaa50234cf1745c))

## [5.15.1](https://github.com/6pac/SlickGrid/compare/5.15.0...5.15.1) (2025-03-19)

### Bug Fixes

* expose `remapAllColumnsRowSpan()` to fix [#1114](https://github.com/6pac/SlickGrid/issues/1114) ([#1115](https://github.com/6pac/SlickGrid/issues/1115)) ([2004591](https://github.com/6pac/SlickGrid/commit/2004591873629c72b26037539c7bfd205333ff4d))

* opening Header Menu shouldn't add Active Header Cell ([#1102](https://github.com/6pac/SlickGrid/issues/1102)) ([4ad285b](https://github.com/6pac/SlickGrid/commit/4ad285b4d46432ded043a37b46f91f2495db7876))

### Features

* add `initialGroupBy` to Draggable Grouping ([878b6cd](https://github.com/6pac/SlickGrid/commit/878b6cdc39f04340e6a2c930b8e3f7885ee8ba2e))

* add `onBeforeRemoveCachedRow` SlickGrid event ([#1113](https://github.com/6pac/SlickGrid/issues/1113)) ([68c773d](https://github.com/6pac/SlickGrid/commit/68c773df04c455ee28fce3596e34389ad0c876fc))

# [5.15.0](https://github.com/6pac/SlickGrid/compare/5.14.3...5.15.0) (2025-01-18)

### Bug Fixes

* add "frozen" class to all slick-pane for easier styling ([#1089](https://github.com/6pac/SlickGrid/issues/1089)) ([967c9d8](https://github.com/6pac/SlickGrid/commit/967c9d8caeb05b636343f2e1181285177eb92722))

* add missing key shortcuts for grid navigation & cell selections ([#1093](https://github.com/6pac/SlickGrid/issues/1093)) ([91e7c8b](https://github.com/6pac/SlickGrid/commit/91e7c8b37949b7b75d01be76f362d27386adfc58))

* never activate more than 1 cell, clear any previous active CSS class ([#1100](https://github.com/6pac/SlickGrid/issues/1100)) ([7ff7170](https://github.com/6pac/SlickGrid/commit/7ff71701c6171ed90e5d12978ea873841ecb87ce))

* remove "active" CSS classes before navigating to another cell ([#1095](https://github.com/6pac/SlickGrid/issues/1095)) ([8a8d3f4](https://github.com/6pac/SlickGrid/commit/8a8d3f41b164a2ee5d2d18a1c3feae2316c3850d))

* shift+mousewheel should scroll horizontally, fixes [#1094](https://github.com/6pac/SlickGrid/issues/1094) ([#1096](https://github.com/6pac/SlickGrid/issues/1096)) ([5003565](https://github.com/6pac/SlickGrid/commit/5003565a12d578b81aa30b04b785b0b33186bff3))

### Features

* add Custom Global Item Data Provider, closes [#262](https://github.com/6pac/SlickGrid/issues/262) ([#1097](https://github.com/6pac/SlickGrid/issues/1097)) ([5be6fa0](https://github.com/6pac/SlickGrid/commit/5be6fa02f9a18a34715650c5829a410e5eb01142))

* add final rowspan implementation ([#1101](https://github.com/6pac/SlickGrid/issues/1101)) ([2e65fa8](https://github.com/6pac/SlickGrid/commit/2e65fa8da2abcff5e279a0cf52afab6a537ba8d9))

# Change Log

All notable changes to this project will be documented in this file.

See [Conventional Commits](https://conventionalcommits.org) for commit guidelines.

## [5.14.3](https://github.com/6pac/SlickGrid/compare/5.14.2...5.14.3) (2024-11-28)

### Bug Fixes

* ensure DOM alterations during initialization are always cleaned up when there are hidden parents and forceFitColumns=true ([#1085](https://github.com/6pac/SlickGrid/issues/1085)) ([c32fe5a](https://github.com/6pac/SlickGrid/commit/c32fe5a0401fbc9e11aa861328eb0163d78f8ad7))

## [5.14.2](https://github.com/6pac/SlickGrid/compare/5.14.1...5.14.2) (2024-11-16)

### Bug Fixes

* ExternalCopyManager shouldn't change body scroll pos, fixes [#1078](https://github.com/6pac/SlickGrid/issues/1078) ([#1080](https://github.com/6pac/SlickGrid/issues/1080)) ([3112099](https://github.com/6pac/SlickGrid/commit/3112099500bc682762bc9d3b0ed0a00fbc9b5f95))

# [5.14.0](https://github.com/6pac/SlickGrid/compare/5.13.1...5.14.0) (2024-10-29)

### Features

* add ViteJS demo ([#1075](https://github.com/6pac/SlickGrid/issues/1075)) ([65724ad](https://github.com/6pac/SlickGrid/commit/65724adf37a55bc5c74a63ffe9ebef518af0f55f))

* replace `@import` with `@use` to fix SASS 2.0 deprecations ([#1074](https://github.com/6pac/SlickGrid/issues/1074)) ([2d084f9](https://github.com/6pac/SlickGrid/commit/2d084f92ad691fc0db8fe475071e728ae14aa18e))

## [5.13.1](https://github.com/6pac/SlickGrid/compare/5.13.0...5.13.1) (2024-10-06)

### Bug Fixes

* removed console.log ([#1067](https://github.com/6pac/SlickGrid/issues/1067)) ([79c1034](https://github.com/6pac/SlickGrid/commit/79c10344a7fea74d2fb3d67b28f87e480f033be6))

* reposition column picker to always be visible ([#1069](https://github.com/6pac/SlickGrid/issues/1069)) ([ff4047f](https://github.com/6pac/SlickGrid/commit/ff4047f7f2bb81183df87217bb92ef54c4e1e7e3))

# [5.13.0](https://github.com/6pac/SlickGrid/compare/5.12.1...5.13.0) (2024-09-21)

### Bug Fixes

* SASS deprecated `lighten` and `darken` methods ([#1063](https://github.com/6pac/SlickGrid/issues/1063)) ([74713b5](https://github.com/6pac/SlickGrid/commit/74713b51461bae8217bd1fab65b100b2dc05869d))

### Performance Improvements

* Optimize SlickGrid handleSelectedRangesChanged by using Set ([#1061](https://github.com/6pac/SlickGrid/issues/1061)) ([8ff354b](https://github.com/6pac/SlickGrid/commit/8ff354bb458b6a96ae92ced7c30748cc5bb3c494))

* Reduce iterative time complexity ([#1060](https://github.com/6pac/SlickGrid/issues/1060)) ([0d07e60](https://github.com/6pac/SlickGrid/commit/0d07e60a36d81f6dd68eb3091b2508c3036357b0))

## [5.12.1](https://github.com/6pac/SlickGrid/compare/5.12.0...5.12.1) (2024-09-07)

### Bug Fixes

* SlickCellExternalCopyManager should work w/hidden cols ([#1053](https://github.com/6pac/SlickGrid/issues/1053)) ([0895deb](https://github.com/6pac/SlickGrid/commit/0895deba5d25225889d8330f7343327d96b8f8b8))

* typo in `setColumnVisibiliy` ([#1057](https://github.com/6pac/SlickGrid/issues/1057)) ([9fcadba](https://github.com/6pac/SlickGrid/commit/9fcadbafa58f6f02c815f76385391a7240e025b8))

* use setTimeout/setInterval from window object with correct TS type ([#1054](https://github.com/6pac/SlickGrid/issues/1054)) ([1995037](https://github.com/6pac/SlickGrid/commit/199503736b79151aca4da8a7abe05f85ed568293))

# [5.12.0](https://github.com/6pac/SlickGrid/compare/5.11.0...5.12.0) (2024-08-23)

### Bug Fixes

* increase virtual scroll render throttling to 10ms ([64bf6ff](https://github.com/6pac/SlickGrid/commit/64bf6ff1c526da3686559092cfe4292db7b6ddf9))

### Features

* add `params.editorOptions` to change Flatpickr Editor date format ([#1048](https://github.com/6pac/SlickGrid/issues/1048)) ([8b46763](https://github.com/6pac/SlickGrid/commit/8b46763ac4aeb38a0098c38cad0b078852b3b399))

### Performance Improvements

* add new `rowTopOffsetRenderType` grid option to use "transform" ([#1050](https://github.com/6pac/SlickGrid/issues/1050)) ([7b7ff83](https://github.com/6pac/SlickGrid/commit/7b7ff831fdb7984633e77d832cc33ceaea3e4253))

* decrease virtual scroll render throttling to 5ms ([#1049](https://github.com/6pac/SlickGrid/issues/1049)) ([b0e7706](https://github.com/6pac/SlickGrid/commit/b0e7706ee4b011f34b382bbb38826ee711b5889f))

# [5.11.0](https://github.com/6pac/SlickGrid/compare/5.10.1...5.11.0) (2024-07-27)

### Bug Fixes

* issue where pinning the first column caused the header to get misaligned, fixes [#1038](https://github.com/6pac/SlickGrid/issues/1038) ([#1039](https://github.com/6pac/SlickGrid/issues/1039)) ([d006605](https://github.com/6pac/SlickGrid/commit/d006605de4adea3ed3e18d7bc180e81d7f1b8493))

### Features

* add new Infinite Scroll example ([#1040](https://github.com/6pac/SlickGrid/issues/1040)) ([060c8a0](https://github.com/6pac/SlickGrid/commit/060c8a0c6c13e4e0389e61bb10403927df508d46))

## [5.10.1](https://github.com/6pac/SlickGrid/compare/5.10.0...5.10.1) (2024-07-06)

### Bug Fixes

* Header Menu should be on top of grid not inside ([#1033](https://github.com/6pac/SlickGrid/issues/1033)) ([b704a81](https://github.com/6pac/SlickGrid/commit/b704a815e97c45d81f59421db36073a4db470981))

* new preheader event should work with any prehader content ([#1034](https://github.com/6pac/SlickGrid/issues/1034)) ([28113f4](https://github.com/6pac/SlickGrid/commit/28113f4473c78fa9fccda7ade279d57c7b4b5d5e))

# [5.10.0](https://github.com/6pac/SlickGrid/compare/5.9.2...5.10.0) (2024-06-19)

### Bug Fixes

* Draggable Grouping drop zone in preheader should take full width ([#1025](https://github.com/6pac/SlickGrid/issues/1025)) ([2c0a41f](https://github.com/6pac/SlickGrid/commit/2c0a41fb11c6b2e2dc136c6c5d766d0b176fd855))

* Draggable Grouping onColumnsReordered missing impactedColumns ([#1026](https://github.com/6pac/SlickGrid/issues/1026)) ([3d342cc](https://github.com/6pac/SlickGrid/commit/3d342cccbe1db9bfd8f2c15a7f746cce738614d6))

* make sure pager element exists before toggling CSS classes ([#1028](https://github.com/6pac/SlickGrid/issues/1028)) ([fe46af0](https://github.com/6pac/SlickGrid/commit/fe46af08662894dc26f1bbd4d182aa0d67cfa1cf))

### Features

* add `iconButtonContainer` option to Grid Menu ([#1018](https://github.com/6pac/SlickGrid/issues/1018)) ([56a24db](https://github.com/6pac/SlickGrid/commit/56a24db1627546d3ff11967af3cc943acba6de44))

* add new `preventDragFromKeys` grid option ([#1024](https://github.com/6pac/SlickGrid/issues/1024)) ([b82f476](https://github.com/6pac/SlickGrid/commit/b82f4762da4d8c8d8f72432c3bdcea7f83bd812f))

* add onPreHeaderContextMenu for Column Picker usage ([#1030](https://github.com/6pac/SlickGrid/issues/1030)) ([ea2c175](https://github.com/6pac/SlickGrid/commit/ea2c1759fa78c47411ba65fda5a8d619d0d8f7e3))

* add optional Top-Header for Drag Grouping + Header Grouping ([#1029](https://github.com/6pac/SlickGrid/issues/1029)) ([cec789c](https://github.com/6pac/SlickGrid/commit/cec789c563378d190529db4836b60d7e34878788))

## [5.9.2](https://github.com/6pac/SlickGrid/compare/5.9.1...5.9.2) (2024-05-07)

### Bug Fixes

* Fix: Tweak setupColumnSort() to fix exception when col no longer exists ([#1016](https://github.com/6pac/SlickGrid/pull/1016))

## [5.9.1](https://github.com/6pac/SlickGrid/compare/5.9.0...5.9.1) (2024-04-16)

### Bug Fixes

* Remove ForceFit deprecation message, fixes ([#603](https://github.com/6pac/SlickGrid/issues/603))

* CellExternalCopyManager plugin restores focus on paste

# [5.9.0](https://github.com/6pac/SlickGrid/compare/5.8.3...5.9.0) (2024-04-06)

### Bug Fixes

* default SlickGrid editors are not assignable to column field 'editor' ([#1005](https://github.com/6pac/SlickGrid/issues/1005)) ([9e1de20](https://github.com/6pac/SlickGrid/commit/9e1de206d9552d6f270b2a46804d42f8994d8013))

* Editor.keyCaptureList is an array of numbers ([#1006](https://github.com/6pac/SlickGrid/issues/1006)) ([fbbff04](https://github.com/6pac/SlickGrid/commit/fbbff041eda3195df3e1d85b543dd43e6c32c642))

* primary entry point to the program isn't set correctly ([#1008](https://github.com/6pac/SlickGrid/issues/1008)) ([0714221](https://github.com/6pac/SlickGrid/commit/07142214b5c32cee617d7fd93f35546d18d07681))

### Features

* add the ability to receive extra filter arguments ([#1007](https://github.com/6pac/SlickGrid/issues/1007)) ([e22d814](https://github.com/6pac/SlickGrid/commit/e22d814e4deae9acc5a7c3c3d68da7982d3cc36d))

## [5.8.3](https://github.com/6pac/SlickGrid/compare/5.8.2...5.8.3) (2024-03-30)

### Bug Fixes

* don't exclude mixin/var SASS files from prod build, fixes [#1003](https://github.com/6pac/SlickGrid/issues/1003) ([a4f980e](https://github.com/6pac/SlickGrid/commit/a4f980e3d8e0387034f42d0815010bed8ed4793e))

## [5.8.2](https://github.com/6pac/SlickGrid/compare/5.8.1...5.8.2) (2024-03-16)

### Bug Fixes

* `column.editor` and `gridOptions.editorFactory` type changed ([#995](https://github.com/6pac/SlickGrid/issues/995)) ([e02cf64](https://github.com/6pac/SlickGrid/commit/e02cf641a393528ae366edacf86b8f3eec6ef8a5))

* realtime trading demo grouping wasn't working ([#991](https://github.com/6pac/SlickGrid/issues/991)) ([180e4e7](https://github.com/6pac/SlickGrid/commit/180e4e7725383f25dca251191a0027788c7f29a2))

## [5.8.1](https://github.com/6pac/SlickGrid/compare/5.8.0...5.8.1) (2024-02-13)

### Bug Fixes

fix for hidden column issue fixes ([#985](https://github.com/6pac/SlickGrid/pull/985)) ([02d0fd2b](02d0fd2b3ee19f2caeef65b8395a15a2640bfe26))

### Performance Improvements

* **core:** convert `for..in` to `Object.keys().forEach` for better perf ([#987](https://github.com/6pac/SlickGrid/issues/987)) ([c0f7b7c](https://github.com/6pac/SlickGrid/commit/c0f7b7c74c3423f9cab44472cc8c8b56ac71e5ad))

# [5.8.0](https://github.com/6pac/SlickGrid/compare/5.7.1...5.8.0) (2024-01-20)

### Bug Fixes

* add grid & cell `role` for screen ready accessibility, fixes [#518](https://github.com/6pac/SlickGrid/issues/518) ([#976](https://github.com/6pac/SlickGrid/issues/976)) ([f4184ef](https://github.com/6pac/SlickGrid/commit/f4184ef302be15401b0ae1e16e12eb2e97ecc815))

* add missing option to control row highlight duration ([#982](https://github.com/6pac/SlickGrid/issues/982)) ([4a49239](https://github.com/6pac/SlickGrid/commit/4a4923967034661f6411e7dcb28fc79d12b0f523))

* **core:** SlickEvent handler event should be type of ArgType ([#970](https://github.com/6pac/SlickGrid/issues/970)) ([1d1b727](https://github.com/6pac/SlickGrid/commit/1d1b727c3b7c43d81b565e040eb23963e4aa5349)), closes [#969](https://github.com/6pac/SlickGrid/issues/969) [#967](https://github.com/6pac/SlickGrid/issues/967)

* DataView options should be optional (TypeScript) ([feb154c](https://github.com/6pac/SlickGrid/commit/feb154c5ddded4f78885ce2acdd6399f90fc4257))

* don't show column header empty title tooltip ([#964](https://github.com/6pac/SlickGrid/issues/964)) ([8ee0f2c](https://github.com/6pac/SlickGrid/commit/8ee0f2c568abb595cc8af1abbcbc9f2cd9b519a7))

* EventHandler subscribed event should be SlickEventData type ([#969](https://github.com/6pac/SlickGrid/issues/969)) ([d960f90](https://github.com/6pac/SlickGrid/commit/d960f90b80988a399d35ba1061cafd29f826af76)), closes [#967](https://github.com/6pac/SlickGrid/issues/967)

* legacyAutosizeColumns should push hidden width as 0 ([#977](https://github.com/6pac/SlickGrid/issues/977)) ([ab634eb](https://github.com/6pac/SlickGrid/commit/ab634eb0b1c83542c5e6ac75f84e16fa02510609))

* regression with `onSelectedRowsChanged` not receiving correct `caller` prop ([#980](https://github.com/6pac/SlickGrid/issues/980)) ([ffbb335](https://github.com/6pac/SlickGrid/commit/ffbb335a3797d932f0860bc223f6cf43eb9068bb))

* TS build error from ItemMetadata and Column intefaces ([e8fd4c8](https://github.com/6pac/SlickGrid/commit/e8fd4c8100b370292e9dfb0c66594a5061b4bb7b))

* updatePagingStatusFromView() should partial PagingInfo ([28198a8](https://github.com/6pac/SlickGrid/commit/28198a882f8c4812cbd40b0f1832652cfea4fd1a))

* when `onDragInit` return false it should stop ([#979](https://github.com/6pac/SlickGrid/issues/979)) ([5471666](https://github.com/6pac/SlickGrid/commit/5471666ae9e41fc1e7dccebe487b0d9d2bf501db)), closes [#978](https://github.com/6pac/SlickGrid/issues/978)

* when `onResizeStart` return false it should stop ([#978](https://github.com/6pac/SlickGrid/issues/978)) ([8c659c9](https://github.com/6pac/SlickGrid/commit/8c659c991bdbc63b93fd8f04ca72e46b020b09a2))

### Features

* add `name` option to CheckboxSelectColumn plugin on columDef ([#972](https://github.com/6pac/SlickGrid/issues/972)) ([039f4ae](https://github.com/6pac/SlickGrid/commit/039f4aefe517488dd16e61f0fa91d104ba9b3e80))

* add column `reorderable` option to optionally lock a column ([#983](https://github.com/6pac/SlickGrid/issues/983)) ([fbcac63](https://github.com/6pac/SlickGrid/commit/fbcac630f43d053c723fc7ae4253764954f554ed))

* change CheckSelectColumn plugin to native HTML for CSP safe code ([#973](https://github.com/6pac/SlickGrid/issues/973)) ([bef663c](https://github.com/6pac/SlickGrid/commit/bef663cb169afaf899052bb977f0760f52e0cb32))

## [5.7.1](https://github.com/6pac/SlickGrid/compare/5.7.0...5.7.1) (2024-01-06)

### Bug Fixes

* allow extra spaces in headerCssClass and other cssClass ([#960](https://github.com/6pac/SlickGrid/issues/960)) ([dc30aea](https://github.com/6pac/SlickGrid/commit/dc30aea72a530cc089a5f32293f657737555961b))

* CellSelectionModel for CustomDataView and SlickCustomTooltip ([#963](https://github.com/6pac/SlickGrid/issues/963)) ([a8b48eb](https://github.com/6pac/SlickGrid/commit/a8b48eb5ba9f741887bd1b8e2819511c4a3cfa47))

* DataView `inlineFilters` should allow ES6 arrow functions ([#962](https://github.com/6pac/SlickGrid/issues/962)) ([d7d1f6d](https://github.com/6pac/SlickGrid/commit/d7d1f6d553ba512f069ac74d494b9ad32f427dd4))

# [5.7.0](https://github.com/6pac/SlickGrid/compare/5.6.1...5.7.0) (2023-12-29)

### Bug Fixes

* `updateColumns()` should be public use with column hidden ([0dc5f6d](https://github.com/6pac/SlickGrid/commit/0dc5f6d75709f9be04c8dd21541d0bdd59704e00))

* `updateColumns()` should be public use with column hidden ([ee8f72f](https://github.com/6pac/SlickGrid/commit/ee8f72f714dcd2783666c3a8e8cd6b34635b52c8))

* applyDefaults should make sure grid options object is defined ([13d2ed0](https://github.com/6pac/SlickGrid/commit/13d2ed04d73cd31051a962249189ca9402c90eb3))

* applyDefaults use provided grid options before applying defaults ([7867d49](https://github.com/6pac/SlickGrid/commit/7867d4960f3215a1db1fb2ded6050d32e4686e3f))

* changing `enableCellNavigation` grid option not working ([#949](https://github.com/6pac/SlickGrid/issues/949)) ([861a268](https://github.com/6pac/SlickGrid/commit/861a268ae3e72e1c8f7453d5dcb8d4c729038a7e))

* **core:** SlickEventHandler should infer handler args Types ([#948](https://github.com/6pac/SlickGrid/issues/948)) ([95d2156](https://github.com/6pac/SlickGrid/commit/95d2156e1bf0174ab33e23269bf08925ac55bf17))

* **deps:** update all dependencies & require Node 18 ([#959](https://github.com/6pac/SlickGrid/issues/959)) ([ddbf5bb](https://github.com/6pac/SlickGrid/commit/ddbf5bb2a4ab8fa21b24e64bb9c7973af1cbd6c2))

* GroupItemMetaDataProvider should implements SlickPlugin ([#956](https://github.com/6pac/SlickGrid/issues/956)) ([508aa7b](https://github.com/6pac/SlickGrid/commit/508aa7b872408c9371f77267921bb053d1f7e290))

* use correct argument type on `setData()` ([0402700](https://github.com/6pac/SlickGrid/commit/0402700b7911bbd4f0f27a0fb27572ec36b29c1e))

### Features

* change DataView Grouping `compileAccumulatorLoop` for CSP safe  ([#952](https://github.com/6pac/SlickGrid/issues/952)) ([be5f74e](https://github.com/6pac/SlickGrid/commit/be5f74ec51170ec96615dbc990aad867d66c6f13))

* **core:** add `rowHighlightCssClass` & `highlightRow()` to SlickGrid ([#950](https://github.com/6pac/SlickGrid/issues/950)) ([33e9f2e](https://github.com/6pac/SlickGrid/commit/33e9f2e724bd9d42a16df48a49f83ddb3efed50f))

### Performance Improvements

* prefer `.forEach` over `for...in` and `for...of` ([#953](https://github.com/6pac/SlickGrid/issues/953)) ([1938048](https://github.com/6pac/SlickGrid/commit/19380484cb4f8abe5553475b9e1f6498a9e20ac1))

## [5.6.1](https://github.com/6pac/SlickGrid/compare/5.6.0...5.6.1) (2023-12-09)

### Bug Fixes

* Row Detail no longer displayed after CSP safe code implemented ([#947](https://github.com/6pac/SlickGrid/issues/947)) ([ba5cea9](https://github.com/6pac/SlickGrid/commit/ba5cea94c983afed2c4cf21c380445da67590ebc))

* the `devMode` should be `false` or an object with other options ([e7ccc1d](https://github.com/6pac/SlickGrid/commit/e7ccc1d60295c417a0ac26b6dcee48b10dc5722e))

* the `devMode` should be `false` or an object with other options ([bbddea7](https://github.com/6pac/SlickGrid/commit/bbddea7aa16982f55406dc7250dd7860d49b2973))

* the `devMode` should be `false` or an object with other options ([8478ff1](https://github.com/6pac/SlickGrid/commit/8478ff13cfb59cb15b500db59cdc065a73aff10f))

# [5.6.0](https://github.com/6pac/SlickGrid/compare/5.5.6...5.6.0) (2023-12-08)

### Bug Fixes

* calling `applyHtmlCode()` with number/boolean ([#942](https://github.com/6pac/SlickGrid/issues/942)) ([b1b4fa2](https://github.com/6pac/SlickGrid/commit/b1b4fa29b2cd7bac43ed43880f0ce2b7820e025f))

* Draggable Grouping, destroy all Sortable instances fixes mem leak ([#943](https://github.com/6pac/SlickGrid/issues/943)) ([eb30086](https://github.com/6pac/SlickGrid/commit/eb30086a93d61396bcd6702359a2a20c58acac09))

### Features

* introduce devMode to support nodejs based unit testing ([#946](https://github.com/6pac/SlickGrid/issues/946)) ([918efa4](https://github.com/6pac/SlickGrid/commit/918efa4b2076e014813ec868aa4cc40349ba271b))

* use PubSub Service with Web Component demo to subscribe instead of SlickEvent ([#859](https://github.com/6pac/SlickGrid/issues/859)) ([7d602e6](https://github.com/6pac/SlickGrid/commit/7d602e61dde840c714daab6b55d8b0eae9eefe98))

## [5.5.6](https://github.com/6pac/SlickGrid/compare/5.5.5...5.5.6) (2023-12-02)

### Bug Fixes

* only allow row drag on cell w/`dnd` or `cell-reorder`, fix [#937](https://github.com/6pac/SlickGrid/issues/937) ([#938](https://github.com/6pac/SlickGrid/issues/938)) ([251c91e](https://github.com/6pac/SlickGrid/commit/251c91e9be9314a1cb040ed7efc09062354f9968)), closes [#897](https://github.com/6pac/SlickGrid/issues/897)

* revamp all cell selection range with key combos, fixes [#935](https://github.com/6pac/SlickGrid/issues/935) ([#940](https://github.com/6pac/SlickGrid/issues/940)) ([c44eda8](https://github.com/6pac/SlickGrid/commit/c44eda86f67a22ff839d849db4e12d84d41718a0))

### Performance Improvements

* skip reapplying empty html when target is already empty ([#932](https://github.com/6pac/SlickGrid/issues/932)) ([564c38d](https://github.com/6pac/SlickGrid/commit/564c38da5d90056f5c0d21511d943c1260b7f675))

## [5.5.5](https://github.com/6pac/SlickGrid/compare/5.5.4...5.5.5) (2023-11-25)

### Bug Fixes

* remove unused CellRange interface, use core SlickRange, fix [#927](https://github.com/6pac/SlickGrid/issues/927) ([#928](https://github.com/6pac/SlickGrid/issues/928)) ([7675dc5](https://github.com/6pac/SlickGrid/commit/7675dc5bb37656e8ea69fc0dd3943e8a42e25244))

* try adding sort icon on non `sortable` column shouldn't throw ([#929](https://github.com/6pac/SlickGrid/issues/929)) ([15d53f5](https://github.com/6pac/SlickGrid/commit/15d53f5ba26ed443185b12cffb6344145ceaf882))

## [5.5.4](https://github.com/6pac/SlickGrid/compare/5.5.3...5.5.4) (2023-11-24)

### Bug Fixes

* `applyHtmlCode` util should always clear targeted native element ([#926](https://github.com/6pac/SlickGrid/issues/926)) ([3167f5f](https://github.com/6pac/SlickGrid/commit/3167f5f30d3f991ecbdabb474d46e02b82d8fdec))

## [5.5.3](https://github.com/6pac/SlickGrid/compare/5.5.2...5.5.3) (2023-11-24)

### Bug Fixes

* change dynamic html string w/CSP safe code to fix scroll, fix [#914](https://github.com/6pac/SlickGrid/issues/914) ([#919](https://github.com/6pac/SlickGrid/issues/919)) ([b672d96](https://github.com/6pac/SlickGrid/commit/b672d96cf28c057c7aec0cbf5097b29c711322d2))

* **common:** cell range decorator should be hidden after onDragEnd ([#924](https://github.com/6pac/SlickGrid/issues/924)) ([b6d02cd](https://github.com/6pac/SlickGrid/commit/b6d02cd10e662f0ce9b361122c5ffeb9d16f4273))

* Draggable shouldn't trigger dragEnd without first dragging ([#921](https://github.com/6pac/SlickGrid/issues/921)) ([012b74c](https://github.com/6pac/SlickGrid/commit/012b74c2ae69fbdcf7405505629c91252bece252))

* interactions remove callback 2x call & add event listeners  to body ([#918](https://github.com/6pac/SlickGrid/issues/918)) ([a37d263](https://github.com/6pac/SlickGrid/commit/a37d263ff315e9b2d2bb1a79efd9612095f46b5b))

### Features

* convert GroupItemMetadataProvider Formatter to native HTML for CSP ([#925](https://github.com/6pac/SlickGrid/issues/925)) ([7ec4309](https://github.com/6pac/SlickGrid/commit/7ec43094e2a70c9dc3abc9f697bb6bdffc1665e7))

## [5.5.2](https://github.com/6pac/SlickGrid/compare/5.5.1...5.5.2) (2023-11-15)

### Bug Fixes

* replace leftover `innerHTML` assignment with CSP safe approach ([#912](https://github.com/6pac/SlickGrid/issues/912)) ([4793068](https://github.com/6pac/SlickGrid/commit/479306864aacf53a84f5525e7a4fae1aadc519da))

* rollback portion of CSP safe code causing regression, fixes [#914](https://github.com/6pac/SlickGrid/issues/914) ([#915](https://github.com/6pac/SlickGrid/issues/915)) ([815922b](https://github.com/6pac/SlickGrid/commit/815922bd1d0c84ed90fad587729ccd13695e13f9))

## [5.5.1](https://github.com/6pac/SlickGrid/compare/5.5.0...5.5.1) (2023-11-14)

### Bug Fixes

* interface for controls/plugins w/Formatter might return HTMLElement ([#911](https://github.com/6pac/SlickGrid/issues/911)) ([9190843](https://github.com/6pac/SlickGrid/commit/9190843818e891297acf9e4337f904c99f1ac58d))

# [5.5.0](https://github.com/6pac/SlickGrid/compare/5.4.2...5.5.0) (2023-11-14)

### Bug Fixes

* add `nonce` grid option set the nonce value for CSP header ([#902](https://github.com/6pac/SlickGrid/issues/902)) ([fc0af7a](https://github.com/6pac/SlickGrid/commit/fc0af7a33844968ef8392e8c4c17f89e9e644d6f))

* add `nonce` grid option set the nonce value for CSP header ([#902](https://github.com/6pac/SlickGrid/issues/902)) ([#905](https://github.com/6pac/SlickGrid/issues/905)) ([fb0e4f5](https://github.com/6pac/SlickGrid/commit/fb0e4f5cb8755d9b3351eafdfbcdf2a4e4aa1016))

* add CSP safe option for DataView filtering and adjusting inline css for CSP ([#908](https://github.com/6pac/SlickGrid/issues/908)) ([ff970c0](https://github.com/6pac/SlickGrid/commit/ff970c077f87f693e2c2d310d1315e26221e1936))

* add missing RowMoveManager `containerCssClass` option ([#906](https://github.com/6pac/SlickGrid/issues/906)) ([5f85574](https://github.com/6pac/SlickGrid/commit/5f8557498cbd2e60de383a525542893dbe59cdc3))

* improve build & types exports for all targets, Node, CJS/ESM ([#910](https://github.com/6pac/SlickGrid/issues/910)) ([9013526](https://github.com/6pac/SlickGrid/commit/9013526bcfc0a137817c362ca5a9963e477fa093))

### Features

* add grid option `enableHtmlRendering` to use pure HTML not string ([#894](https://github.com/6pac/SlickGrid/issues/894)) ([448ec4f](https://github.com/6pac/SlickGrid/commit/448ec4f380fd6f25a641d4902f7205d935c41eed))

## [5.4.2](https://github.com/6pac/SlickGrid/compare/5.4.1...5.4.2) (2023-11-02)

### Bug Fixes

* misaligned column headers after horizontal scroll then freeze ([#901](https://github.com/6pac/SlickGrid/issues/901)) ([7f11eff](https://github.com/6pac/SlickGrid/commit/7f11eff8b2b82c7541bb114d49f05be026fa60df))

## [5.4.1](https://github.com/6pac/SlickGrid/compare/5.4.0...5.4.1) (2023-11-01)

### Bug Fixes

* add `allowDragFromClosest` to make `.slick-cell` or child draggable ([#897](https://github.com/6pac/SlickGrid/issues/897)) ([282fbb4](https://github.com/6pac/SlickGrid/commit/282fbb4ce1e6a16c236d3842dd7c1d2bfc4fa016))

* create CSS rules by style element doesn't work in salesforce ([#900](https://github.com/6pac/SlickGrid/issues/900)) ([4548fa0](https://github.com/6pac/SlickGrid/commit/4548fa08f7627c90828913888d965153a6f6eeb2))

* regression with RowMoveManager, row could no longer be moved ([#896](https://github.com/6pac/SlickGrid/issues/896)) ([02226bd](https://github.com/6pac/SlickGrid/commit/02226bd7746482c59554b096d536e257762536c3)), closes [#865](https://github.com/6pac/SlickGrid/issues/865)

# [5.4.0](https://github.com/6pac/SlickGrid/compare/5.3.1...5.4.0) (2023-11-01)

### Bug Fixes

* dynamically create CSS rules via JS instead of innerHTML ([#883](https://github.com/6pac/SlickGrid/issues/883)) ([a08b0f8](https://github.com/6pac/SlickGrid/commit/a08b0f8f80ec1ce994dd71a3fde20fb85fdb2541)), closes [#878](https://github.com/6pac/SlickGrid/issues/878)

* HeaderMenu `items` prop for sub-menus should be optional ([b5576de](https://github.com/6pac/SlickGrid/commit/b5576de70aabc1af154e88f29cf003288d0dfeb8))

* replace a few innerHTML by more secure alternatives ([#885](https://github.com/6pac/SlickGrid/issues/885)) ([53ab293](https://github.com/6pac/SlickGrid/commit/53ab293e6fc862a2c4fa3729cb11f0b916b66bc2))

* sub-menu event listeners leaking when closing sub-menus ([#888](https://github.com/6pac/SlickGrid/issues/888)) ([338ea2a](https://github.com/6pac/SlickGrid/commit/338ea2aa62337cba37e2e19cf9c6cac5fd884ccd))

## [5.3.1](https://github.com/6pac/SlickGrid/compare/5.3.0...5.3.1) (2023-10-25)

### Bug Fixes

* add `throwWhenFrozenNotAllViewable` grid option to avoid throwing ([#882](https://github.com/6pac/SlickGrid/issues/882)) ([a9e7e53](https://github.com/6pac/SlickGrid/commit/a9e7e5346271a2d8dffe7f46bd19929ef02e66c0))

* add more checks around cached rows ([#881](https://github.com/6pac/SlickGrid/issues/881)) ([fb2fa28](https://github.com/6pac/SlickGrid/commit/fb2fa288826970f62eebea39a67a396fa563a4f5))

# [5.3.0](https://github.com/6pac/SlickGrid/compare/5.2.0...5.3.0) (2023-10-24)

### Bug Fixes

* deprecate GridMenu `customItems` in favor of `commandItems` ([#872](https://github.com/6pac/SlickGrid/issues/872)) ([dd63c36](https://github.com/6pac/SlickGrid/commit/dd63c3671be15b8b6e93c3139178175271f6f611))

* deprecate HeaderMenu `items` in favor of `commandItems` ([3987789](https://github.com/6pac/SlickGrid/commit/3987789dc371985cf9d9f777083273ab3c61380e))

* Grid Menu mouseover event should work with `commandItems` array ([#875](https://github.com/6pac/SlickGrid/issues/875)) ([94aee91](https://github.com/6pac/SlickGrid/commit/94aee9174c51dded23281ec3a78486e4a92f3e60))

* make sure rowNode exists before trying to loop on it ([#877](https://github.com/6pac/SlickGrid/issues/877)) ([bebec5f](https://github.com/6pac/SlickGrid/commit/bebec5ff6a55dece7eff4e54c5d14c6194035200))

* replace `.slick-gridmenu-custom` by `.slick-gridmenu-command-list` ([#876](https://github.com/6pac/SlickGrid/issues/876)) ([2cc3175](https://github.com/6pac/SlickGrid/commit/2cc31755f420f8a4f6792b5e3be075deb0c7b3d8))

### Features

* add `subMenuOpenByEvent` option to open sub-menus via mouseover ([#871](https://github.com/6pac/SlickGrid/issues/871)) ([78ea6ae](https://github.com/6pac/SlickGrid/commit/78ea6ae6c0fb3209443e6db5c36f2db731bf2556))

# [5.2.0](https://github.com/6pac/SlickGrid/compare/5.1.0...5.2.0) (2023-10-21)

### Bug Fixes

* add `containerCssClass` to RowMove to fix cell styling issue with icons ([#865](https://github.com/6pac/SlickGrid/issues/865)) ([5abad6d](https://github.com/6pac/SlickGrid/commit/5abad6d65fdb36e68e0186e69b1fdbe542fc1bfa))

* argument of `getViewportNode()` should all be optional ([#860](https://github.com/6pac/SlickGrid/issues/860)) ([09e7617](https://github.com/6pac/SlickGrid/commit/09e7617fb978b6a9cc8f71bcc9ed4ec056c875db))

* CellSelectionModel calculate page row count only once ([#858](https://github.com/6pac/SlickGrid/issues/858)) ([65c2382](https://github.com/6pac/SlickGrid/commit/65c2382386f45e6bae20995323515b1533b4d227))

* should use strict ESLint & TypeScript code ([#863](https://github.com/6pac/SlickGrid/issues/863)) ([f1abfd8](https://github.com/6pac/SlickGrid/commit/f1abfd8e723a2c4f60c52700cfc290db6ad32d32))

### Features

* add sub-menu(s) to CellMenu & ContextMenu plugins ([#867](https://github.com/6pac/SlickGrid/issues/867)) ([0309ec4](https://github.com/6pac/SlickGrid/commit/0309ec47470ba61b47eb22bf82f253d0c733171f))

* add sub-menu(s) to GridMenu control ([#868](https://github.com/6pac/SlickGrid/issues/868)) ([24f30f6](https://github.com/6pac/SlickGrid/commit/24f30f6220b627c3e9c1b2d5d684ed9c04b67d10))

* add sub-menu(s) to HeaderMenu plugin ([#869](https://github.com/6pac/SlickGrid/issues/869)) ([6eaee7a](https://github.com/6pac/SlickGrid/commit/6eaee7aaeba975152fcb3bfd64f09b1896443189))

# [5.1.0](https://github.com/6pac/SlickGrid/compare/5.0.1...5.1.0) (2023-10-03)

### Bug Fixes

* active cell loses focus after editing or column reordering ([#851](https://github.com/6pac/SlickGrid/issues/851)) ([fc3bd25](https://github.com/6pac/SlickGrid/commit/fc3bd251872ab0cd1bc5aaa264f34283a5284659))

* add `autoEditNewRow` option to disable auto-edit new row, fix [#445](https://github.com/6pac/SlickGrid/issues/445) ([#855](https://github.com/6pac/SlickGrid/issues/855)) ([f0fa0bd](https://github.com/6pac/SlickGrid/commit/f0fa0bd25c04a6fe9c4f2ed82b8b504e63423592))

### Features

* add option to cancel Row Detail opening, closes [#378](https://github.com/6pac/SlickGrid/issues/378) ([#852](https://github.com/6pac/SlickGrid/issues/852)) ([1ad9f5c](https://github.com/6pac/SlickGrid/commit/1ad9f5ca388da363c81695ed711c32dc5cdc8afc))

* add pageUp/pageDown/home/end to SlickCellSelection, fixes [#794](https://github.com/6pac/SlickGrid/issues/794) ([#854](https://github.com/6pac/SlickGrid/issues/854)) ([f4956e4](https://github.com/6pac/SlickGrid/commit/f4956e426d34c01edc007356f8b6a50328c09a71))

## [5.0.1](https://github.com/6pac/SlickGrid/compare/5.0.0...5.0.1) (2023-09-27)

### Bug Fixes

* add missing font-size CSS var for grid top header ([9bb45a1](https://github.com/6pac/SlickGrid/commit/9bb45a144d3f185d180f8b1dc24c6e29c698fcd0))

* DataView setFilter had incorrect type, fixes [#848](https://github.com/6pac/SlickGrid/issues/848) ([#849](https://github.com/6pac/SlickGrid/issues/849)) ([3efb3f5](https://github.com/6pac/SlickGrid/commit/3efb3f5b1832e64f436536b5a2b8fec3424e1c88))

* remove devDependencies & scripts from npm publish ([0d9784a](https://github.com/6pac/SlickGrid/commit/0d9784a0ae82e1d6b34deb71d495803c0538a6a4))

# [5.0.0](https://github.com/6pac/SlickGrid/compare/4.0.1...5.0.0) (2023-09-19)

### Please read the [Migration Guide v5.0](https://github.com/6pac/SlickGrid/wiki/Major-version-5.0-%E2%80%90-ES6-ESM-and-TypeScript-Support)

---

### Breaking Change ⚠️

* prepare official 5.0 version release ([#845](https://github.com/6pac/SlickGrid/pull/845)) ([ad85e1](https://github.com/6pac/SlickGrid/commit/ad85e1234eef2548f5f4df34afebf18058ef9d33))

# [5.0.0-alpha.3](https://github.com/6pac/SlickGrid/compare/5.0.0-alpha.5...5.0.0-alpha.3) (2023-09-19)

### Bug Fixes

* invalid argument type for setSelectedIds() method ([330e0e3](https://github.com/6pac/SlickGrid/commit/330e0e3e6f233439532804cafccf65e5781a9dd3))

# [5.0.0-alpha.1](https://github.com/6pac/SlickGrid/compare/5.0.0-alpha.0...5.0.0-alpha.1) (2023-09-19)

### Bug Fixes

* CJS fallbacks should be at the end not at beginning ([a244ada](https://github.com/6pac/SlickGrid/commit/a244ada34bf47489c6c5064e405a6d2ae6046aca))

* copying multiple times only kept last undo CellExternalCopyManager ([cdda3fb](https://github.com/6pac/SlickGrid/commit/cdda3fb433c8350eecfe2e36f64ee26b083e3db6))

### Features

* add new trading platform high frequency update grid ([#835](https://github.com/6pac/SlickGrid/issues/835)) ([f86371b](https://github.com/6pac/SlickGrid/commit/f86371bdc15b76037f912717018e743c4202f232))

* migrate all Controls to TypeScript ([#808](https://github.com/6pac/SlickGrid/issues/808)) ([0d129bd](https://github.com/6pac/SlickGrid/commit/0d129bd4ffed69d913681e7f7ad7fd558b1ca7ec))

* migrate all Decorator & Selection Plugins to TypeScript ([#812](https://github.com/6pac/SlickGrid/issues/812)) ([cf3049e](https://github.com/6pac/SlickGrid/commit/cf3049ee05936b64bfe1abdc2aac932eb4a9751c))

* migrate all Menu/Buttons Plugins to TypeScript ([#811](https://github.com/6pac/SlickGrid/issues/811)) ([c66c429](https://github.com/6pac/SlickGrid/commit/c66c429246be74fa13e7b0c5917f6d81c36d0049))

* migrate CheckboxSelector & State Plugins to TypeScript ([#813](https://github.com/6pac/SlickGrid/issues/813)) ([2da9f7f](https://github.com/6pac/SlickGrid/commit/2da9f7f8fad1542bb15026bf0472d3462955b3ac))

* migrate CustomTooltip Plugin to TypeScript ([#816](https://github.com/6pac/SlickGrid/issues/816)) ([0f2b417](https://github.com/6pac/SlickGrid/commit/0f2b417fad5fb5ef3fd0456694d55fdee9af9ae9))

* migrate Draggable Grouping Plugins to TypeScript ([#814](https://github.com/6pac/SlickGrid/issues/814)) ([0037c7d](https://github.com/6pac/SlickGrid/commit/0037c7d831314706cc238340406e250f2d26ee64))

* migrate RemoteModel Plugins to TypeScript ([#823](https://github.com/6pac/SlickGrid/issues/823)) ([7a816e2](https://github.com/6pac/SlickGrid/commit/7a816e22333e817cc9f8d415beeedba9e01ad20f))

* migrate Resizer Plugin to TypeScript ([#815](https://github.com/6pac/SlickGrid/issues/815)) ([762ec3d](https://github.com/6pac/SlickGrid/commit/762ec3d3a3c08335ce2fec40d04bbaceb91ddeae))

* migrate RowDetail Plugin to TypeScript ([#822](https://github.com/6pac/SlickGrid/issues/822)) ([685b009](https://github.com/6pac/SlickGrid/commit/685b00922fae002b946b50efdae53dfafb277c54))

* migrate RowMoveManager Plugins to TypeScript ([#817](https://github.com/6pac/SlickGrid/issues/817)) ([8ad65ca](https://github.com/6pac/SlickGrid/commit/8ad65ca512e56a7c27d0b08ebcce656c4cf90c65))

* remove deprecated DataView methods ([#833](https://github.com/6pac/SlickGrid/issues/833)) ([0f3ba49](https://github.com/6pac/SlickGrid/commit/0f3ba49b103e7094089f917ad36d4da294618ea2))

## [4.0.1](https://github.com/6pac/SlickGrid/compare/4.0.0...4.0.1) (2023-06-30)

### Bug Fixes

* `getComputedStyle` could throw when DOM element is invalid ([#800](https://github.com/6pac/SlickGrid/issues/800)) ([2cecba1](https://github.com/6pac/SlickGrid/commit/2cecba1f25ca32a4c4e1384ed94c5234bb73140c))

* `onBeforeAppendCell` should only be used when it's a string ([#802](https://github.com/6pac/SlickGrid/issues/802)) ([b367209](https://github.com/6pac/SlickGrid/commit/b36720937d7276ed344979edb83b0e281a75d9df))

* allow for multiple css class names, fixes [#795](https://github.com/6pac/SlickGrid/issues/795) ([#797](https://github.com/6pac/SlickGrid/issues/797)) ([ab644b4](https://github.com/6pac/SlickGrid/commit/ab644b40516fb2f41f861f7010378c6f4d41adb9))

* **demo:** calling cancel or close button should close modal ([#790](https://github.com/6pac/SlickGrid/issues/790)) ([6edfdd7](https://github.com/6pac/SlickGrid/commit/6edfdd724b7982ea49767179998413b98f7254cd))

* **demo:** example with 3 plugins not sorting correctly ([#788](https://github.com/6pac/SlickGrid/issues/788)) ([e749aa9](https://github.com/6pac/SlickGrid/commit/e749aa968e9e2365d56ef81fa02e972b0777c722))

* Grid Menu is shown twice after changing frozen options ([#793](https://github.com/6pac/SlickGrid/issues/793)) ([b458c23](https://github.com/6pac/SlickGrid/commit/b458c235cfa1b3b7b2b2782469eeed5aa37099d8))

* make sure DOM element is valid before calling method on it ([#801](https://github.com/6pac/SlickGrid/issues/801)) ([b31a797](https://github.com/6pac/SlickGrid/commit/b31a797b8e1f25bd53a30b501ce20b2380e6d9f9))

* remove invalid TS type and invalid this object ([#786](https://github.com/6pac/SlickGrid/issues/786)) ([ca2393c](https://github.com/6pac/SlickGrid/commit/ca2393c553c3250a891a1d37e1145e74c326a114))

* replace some DOM Element functions not supported in Salesforce ([#796](https://github.com/6pac/SlickGrid/issues/796)) ([e427bd2](https://github.com/6pac/SlickGrid/commit/e427bd2e68edc14addfe04c1dc13ce1530334ea9))

### Features

* exclude checkbox selection from col picker/grid menu ([#787](https://github.com/6pac/SlickGrid/issues/787)) ([0b339e3](https://github.com/6pac/SlickGrid/commit/0b339e385d6341dd549a4c319b1963d702a127c7))

### Reverts

* Revert "feat: provide another styling theme (#779)" (#784) ([dafe1d1](https://github.com/6pac/SlickGrid/commit/dafe1d17debde0ea02635374f1eb6f2aa69c88e1)), closes [#779](https://github.com/6pac/SlickGrid/issues/779) [#784](https://github.com/6pac/SlickGrid/issues/784)

# [4.0.0](https://github.com/6pac/SlickGrid/compare/3.0.4...4.0.0) (2023-05-28)

### Please read the [Migration Guide v4.0](https://github.com/6pac/SlickGrid/wiki/Major-version-4.0---Removal-of-jQuery-requirement)

### Bug Fixes

* `idxById` could be undefined when changing page in SPA ([#782](https://github.com/6pac/SlickGrid/issues/782)) ([222725f](https://github.com/6pac/SlickGrid/commit/222725f0f68b993232bc2fabb725eada6208bf67))

* columnpicker and column order for hidden columns ([034108d](https://github.com/6pac/SlickGrid/commit/034108ddde688586e67b44f9d58e8d4d0d773767))

* dist source map file naming was incorrect ([#730](https://github.com/6pac/SlickGrid/issues/730)) ([aa4093a](https://github.com/6pac/SlickGrid/commit/aa4093a2b1d2afa791a645c65518fb2c35f50204))

* enable AutoScroll with SortableJS for column reordering, fixes [#735](https://github.com/6pac/SlickGrid/issues/735) ([c9ee9af](https://github.com/6pac/SlickGrid/commit/c9ee9af2df9ae8fdc8611fc0131a753a3e1e6cc3))

* enable AutoScroll with SortableJS for column reordering, fixes [#735](https://github.com/6pac/SlickGrid/issues/735) ([#736](https://github.com/6pac/SlickGrid/issues/736)) ([9fa0860](https://github.com/6pac/SlickGrid/commit/9fa0860253e48ccd2690d7e5e65cd8fc0afccec5))

* final fix for ColumnPicker and column hidden property ([000865d](https://github.com/6pac/SlickGrid/commit/000865d8823a66bd9f5289140bfb82d4d4b4254c))

* make sure column is defined before calling hidden prop ([#783](https://github.com/6pac/SlickGrid/issues/783)) ([29572a6](https://github.com/6pac/SlickGrid/commit/29572a68bc8f3246feeacd41036189c59e0ad9a6))

* rollback JS event passive mode in SlickGrid ([#778](https://github.com/6pac/SlickGrid/issues/778)) ([e61547e](https://github.com/6pac/SlickGrid/commit/e61547ea980ee42accac6cb4c2e76627c97599e4)), closes [#769](https://github.com/6pac/SlickGrid/issues/769)

### Features

* provide another styling theme ([#779](https://github.com/6pac/SlickGrid/issues/779)) ([bc96ddf](https://github.com/6pac/SlickGrid/commit/bc96ddf84df58bc530fcbc61f37b8db900523a27))

# [4.0.0-beta.0](https://github.com/6pac/SlickGrid/compare/3.0.4...4.0.0-beta.0) (2023-05-17)

### Please read the [Migration Guide v4.0](https://github.com/6pac/SlickGrid/wiki/Major-version-4.0---Removal-of-jQuery-requirement)

---

### Bug Fixes

* add missing aria accessibility ([#764](https://github.com/6pac/SlickGrid/issues/764)) ([897cc55](https://github.com/6pac/SlickGrid/commit/897cc55441625ab1bd3dd556c7c54d4796ce5f1d)), closes [#586](https://github.com/6pac/SlickGrid/issues/586) [#587](https://github.com/6pac/SlickGrid/issues/587) [#588](https://github.com/6pac/SlickGrid/issues/588) [#678](https://github.com/6pac/SlickGrid/issues/678)

* addresses all issues found in jQuery removal previous PR [#734](https://github.com/6pac/SlickGrid/issues/734) ([#742](https://github.com/6pac/SlickGrid/issues/742)) ([b3a6575](https://github.com/6pac/SlickGrid/commit/b3a6575bd913f5b8aa0c81dfe88b71519a7a846e))

* **core:** set wheel/touch listeners to passive for better perf ([#769](https://github.com/6pac/SlickGrid/issues/769)) ([b62e25d](https://github.com/6pac/SlickGrid/commit/b62e25d537c9a6cfb8b2004ad898b6bb0635dfd8))

* dist source map file naming was incorrect ([#730](https://github.com/6pac/SlickGrid/issues/730)) ([aa4093a](https://github.com/6pac/SlickGrid/commit/aa4093a2b1d2afa791a645c65518fb2c35f50204))

* enable AutoScroll with SortableJS for column reordering, fixes [#735](https://github.com/6pac/SlickGrid/issues/735) ([#736](https://github.com/6pac/SlickGrid/issues/736)) ([2c56433](https://github.com/6pac/SlickGrid/commit/2c5643313f7379877d4e4320bbe7b9de9585438c))

* filter header row should follow grid scroll ([98aeb9b](https://github.com/6pac/SlickGrid/commit/98aeb9b9b19ca2972af214629c62efc20330b5a0))

* scrolling for all containers should work for regular & frozen grids ([2405fe6](https://github.com/6pac/SlickGrid/commit/2405fe62b970eb84e5f24f7f5fbcb3f7b3469c78))

* throw error when freezing columns are wider than canvas ([#773](https://github.com/6pac/SlickGrid/issues/773)) ([bc60d8a](https://github.com/6pac/SlickGrid/commit/bc60d8ac4c9ab7fffbc38420e8a6c5b7234830dd)), closes [#667](https://github.com/6pac/SlickGrid/issues/667)

* toggling frozen rows should recalc scroll height, closes [#737](https://github.com/6pac/SlickGrid/issues/737) ([#774](https://github.com/6pac/SlickGrid/issues/774)) ([46db491](https://github.com/6pac/SlickGrid/commit/46db4914c19dd3c6789aaeed22cda91664a415fa))

### Features

* **controls:** remove jQuery from Slick Pager control ([#762](https://github.com/6pac/SlickGrid/issues/762)) ([ed0507b](https://github.com/6pac/SlickGrid/commit/ed0507bff30dc28f6e8b3f3ee7bf0f7339fd2282))

* Enable hidden property for column. Adds example-column-hidden, method… ([#765](https://github.com/6pac/SlickGrid/issues/765)) ([78540ef](https://github.com/6pac/SlickGrid/commit/78540ef2339dc3d47ca2faba78b7be3963e14ad0))

* **plugin:** convert slick.autotooltips to vanillaJS ([#745](https://github.com/6pac/SlickGrid/issues/745)) ([133d783](https://github.com/6pac/SlickGrid/commit/133d783d508e8c55d0b8196b90725079164e986d))

* **plugins:** convert copy manager plugins to vanillaJS ([#746](https://github.com/6pac/SlickGrid/issues/746)) ([47b571d](https://github.com/6pac/SlickGrid/commit/47b571d1fc376af01cb895d19f42205c8a34ddca))

* **plugins:** convert slick.draggablegrouping to vanillaJS ([#744](https://github.com/6pac/SlickGrid/issues/744)) ([59b0d2e](https://github.com/6pac/SlickGrid/commit/59b0d2e9f2ad549bb67982289b6c27862bab9ee1))

* **plugins:** remove jQuery from CellMenu & ContextMenu plugins ([#753](https://github.com/6pac/SlickGrid/issues/753)) ([c4671be](https://github.com/6pac/SlickGrid/commit/c4671be7385b8bac8fdfb82769f726bf8705bf84))

* **plugins:** remove jQuery from CheckboxSelectColumn plugins ([#755](https://github.com/6pac/SlickGrid/issues/755)) ([57160af](https://github.com/6pac/SlickGrid/commit/57160af7e5290730c0528f1cfebcaadae86820c3))

* **plugins:** remove jQuery from ColumnPicker & GridMenu controls ([#752](https://github.com/6pac/SlickGrid/issues/752)) ([9ea0d9a](https://github.com/6pac/SlickGrid/commit/9ea0d9a7fa5a1c453e737a60cd0f1292f822ac3b))

* **plugins:** remove jQuery from Grid Resizer plugin ([#758](https://github.com/6pac/SlickGrid/issues/758)) ([5deb818](https://github.com/6pac/SlickGrid/commit/5deb8188424f6cbc0876f4053c0dc5400212c70b))

* **plugins:** remove jQuery from Grid State plugin ([#757](https://github.com/6pac/SlickGrid/issues/757)) ([aa8dc63](https://github.com/6pac/SlickGrid/commit/aa8dc63b3e6e635c6a6419d79a5a2a29e2b29762))

* **plugins:** remove jQuery from header buttons/menus plugins ([#748](https://github.com/6pac/SlickGrid/issues/748)) ([58701c4](https://github.com/6pac/SlickGrid/commit/58701c4288744a1288b8cddbd9432b0d709ead30))

* **plugins:** remove jQuery from range decorator selection model ([#754](https://github.com/6pac/SlickGrid/issues/754)) ([6724f1d](https://github.com/6pac/SlickGrid/commit/6724f1db8d2a013d999e563ffab9a35897a72afb))

* **plugins:** remove jQuery from Row Detail plugin ([#760](https://github.com/6pac/SlickGrid/issues/760)) ([72e6139](https://github.com/6pac/SlickGrid/commit/72e61391147656151e22bc25abb583a0cba5cc89))

* **plugins:** remove jQuery from RowMove plugins ([#756](https://github.com/6pac/SlickGrid/issues/756)) ([8c72373](https://github.com/6pac/SlickGrid/commit/8c72373e6bcab2f1972de9a774ec89bc0ed8c187))

* **plugins:** remove jQuery from slick.customtooltip plugin ([#747](https://github.com/6pac/SlickGrid/issues/747)) ([aac6eec](https://github.com/6pac/SlickGrid/commit/aac6eecf99cfbbad7787cdbdfd95935955148fc2))

* remove legacy TreeColumns code - now unused ([#775](https://github.com/6pac/SlickGrid/issues/775)) ([af82a57](https://github.com/6pac/SlickGrid/commit/af82a570ba79e796400fc1e2ba265ffe2dafd480))

## [3.0.4](https://github.com/6pac/SlickGrid/compare/3.0.3...3.0.4) (2023-02-15)

### Features

* add `autoCommitEdit` grid option ([#725](https://github.com/6pac/SlickGrid/issues/725)) ([6225f46](https://github.com/6pac/SlickGrid/commit/6225f466314c6b1a343132d5e6cdceea16c9e6d6))

## [3.0.3](https://github.com/6pac/SlickGrid/compare/3.0.2...3.0.3) (2023-02-04)

### Bug Fixes

* cell selection in Firefox not working, fixes [#714](https://github.com/6pac/SlickGrid/issues/714) ([#715](https://github.com/6pac/SlickGrid/issues/715)) ([3583ffc](https://github.com/6pac/SlickGrid/commit/3583ffc8a6ed26c85132ab7cbcc7fb2ca5cbc024))

* horizontal scrolling can cause screen flickering ([#722](https://github.com/6pac/SlickGrid/issues/722)) ([0d4d943](https://github.com/6pac/SlickGrid/commit/0d4d943a2f952d7477c16bff98778a6223de6a37))

### Features

* **dataView:** add option to apply row selection to all pages ([#716](https://github.com/6pac/SlickGrid/issues/716)) ([6e4e83a](https://github.com/6pac/SlickGrid/commit/6e4e83a50e34beca776eb14e8c88dbf42dafa640)), closes [#689](https://github.com/6pac/SlickGrid/issues/689)

## [3.0.2](https://github.com/6pac/SlickGrid/compare/3.0.1...3.0.2) (2022-11-14)

## [3.0.1](https://github.com/6pac/SlickGrid/compare/2.4.45...3.0.1) (2022-11-14)

### Bug Fixes

* adjust the left/right canvas width properly when fullWidthRows is used ([#664](https://github.com/6pac/SlickGrid/issues/664)) ([d3de81c](https://github.com/6pac/SlickGrid/commit/d3de81cab64ca68ffa3cbb3e6ac7518414a97057))

* auto-scroll should work even without jQueryUI ([#703](https://github.com/6pac/SlickGrid/issues/703)) ([afca1a2](https://github.com/6pac/SlickGrid/commit/afca1a2a313aec063602d35bd17f849f22514374))

* auto-scroll should work even without jQueryUI ([#703](https://github.com/6pac/SlickGrid/issues/703)) ([4e5397d](https://github.com/6pac/SlickGrid/commit/4e5397d87e03288ff6c07fe34bad7f5326584ecd))

* **editors:** allow input editing with Flatpickr editor ([#704](https://github.com/6pac/SlickGrid/issues/704)) ([2d64e47](https://github.com/6pac/SlickGrid/commit/2d64e4788f575351b5408b6bf432fe0d049a4482))

* ensure H scrollbar is aways detected in resizeCanvas(). Fixes [#709](https://github.com/6pac/SlickGrid/issues/709) ([71bfd9a](https://github.com/6pac/SlickGrid/commit/71bfd9a57cac75280f6bab90532707721109fc6b))

* revert [#674](https://github.com/6pac/SlickGrid/issues/674) and disable v scrolling only where options.autoHeight is ([b156cfb](https://github.com/6pac/SlickGrid/commit/b156cfbdaba04c76cf3bfeeb9977b2a94922cb28)), closes [#711](https://github.com/6pac/SlickGrid/issues/711)

### Features

* **tooltip:** add new "center" and invert left/right align ([#712](https://github.com/6pac/SlickGrid/issues/712)) ([e26eeaf](https://github.com/6pac/SlickGrid/commit/e26eeaf2f51b8bbde7c16dda937273386dbf0ace))

# [3.0.0](https://github.com/6pac/SlickGrid/compare/2.4.45...3.0.0) (2022-10-09)

### Bug Fixes

* adjust the left/right canvas width properly when fullWidthRows is used ([#664](https://github.com/6pac/SlickGrid/issues/664)) ([d3de81c](https://github.com/6pac/SlickGrid/commit/d3de81cab64ca68ffa3cbb3e6ac7518414a97057))

* ensure npm exits (otherwise need to ctrl-c to get back to command prompt) ([6dd4649](https://github.com/6pac/SlickGrid/commit/6dd4649611c009b8546f0c382a7a18aca616b2db))

* gitCurrentBranchName should return the branch name not a process result object ([b25be57](https://github.com/6pac/SlickGrid/commit/b25be57ed6880ec30adec1541d829069db4c86ef))

* ignore untracked files in update script ([f213d8b](https://github.com/6pac/SlickGrid/commit/f213d8b533e171c35b94bd73bde018b2469144b8))

* replace inquirer with direct keyboard input ([7f12612](https://github.com/6pac/SlickGrid/commit/7f126121f67617aaca2e8931f12ec20a2c55ac1e))

### Features

* add npm scripts to create new version release & npm publish ([#701](https://github.com/6pac/SlickGrid/issues/701)) ([017bc7f](https://github.com/6pac/SlickGrid/commit/017bc7fde29745197c3a52d01f296f51ac58af94))

* BREAKING CHANGE - replace jQueryUI with SortableJS ([#695](https://github.com/6pac/SlickGrid/issues/695)) ([386cd58](https://github.com/6pac/SlickGrid/commit/386cd5813ce30c47891bbdf039ffddb89d9d24a3))

## [2.4.45](https://github.com/6pac/SlickGrid/compare/2.4.44...2.4.45) (2022-07-27)

## [2.4.44](https://github.com/6pac/SlickGrid/compare/2.4.43...2.4.44) (2021-12-06)

### Bug Fixes

* avoid showing empty text tooltip ([#658](https://github.com/6pac/SlickGrid/issues/658)) ([aafe999](https://github.com/6pac/SlickGrid/commit/aafe999d770eeaec30dcc138f9eb935e1ad970ca))

### Features

* add extra caller property to onSelectedRowsChanged ([#659](https://github.com/6pac/SlickGrid/issues/659)) ([e693a0c](https://github.com/6pac/SlickGrid/commit/e693a0c8b8290120eeabbcee41d5b249be248be0))

* add grid option to provide optional sanitizer function ([#657](https://github.com/6pac/SlickGrid/issues/657)) ([416992e](https://github.com/6pac/SlickGrid/commit/416992ed69f99faef55c495eb728dc0b87710993)), closes [#652](https://github.com/6pac/SlickGrid/issues/652)

* Auto scroll the viewport when dragging to make selection ([#656](https://github.com/6pac/SlickGrid/issues/656)) ([c06e3a3](https://github.com/6pac/SlickGrid/commit/c06e3a319e29ed6a72adccfa8d6a6dd8bae05429))

## [2.4.43](https://github.com/6pac/SlickGrid/compare/2.4.42...2.4.43) (2021-10-23)

### Features

* add basic html sanitizer w/regex to avoid xss scripting attack ([#652](https://github.com/6pac/SlickGrid/issues/652)) ([ffc682b](https://github.com/6pac/SlickGrid/commit/ffc682bbe39b62c17255f821c085db1e9cd0987e))

* add new Custom Tooltip plugin ([#650](https://github.com/6pac/SlickGrid/issues/650)) ([07cad59](https://github.com/6pac/SlickGrid/commit/07cad5934bb9940830f764359b5b64bd3fabf7ba))

* show a shadow element of the row being moved/dragged ([#651](https://github.com/6pac/SlickGrid/issues/651)) ([c6cfe18](https://github.com/6pac/SlickGrid/commit/c6cfe18bb9829a7840abe2ba45a074c06f89f03f))

## [2.4.42](https://github.com/6pac/SlickGrid/compare/2.4.41...2.4.42) (2021-09-28)

### Bug Fixes

* regression introduced by PR [#640](https://github.com/6pac/SlickGrid/issues/640) and commit f12f4cc ([#644](https://github.com/6pac/SlickGrid/issues/644)) ([aa21e33](https://github.com/6pac/SlickGrid/commit/aa21e3385f345c8d684533adad5d89c6a8c73ebc))

## [2.4.41](https://github.com/6pac/SlickGrid/compare/2.4.40...2.4.41) (2021-09-26)

## [2.4.40](https://github.com/6pac/SlickGrid/compare/2.4.39...2.4.40) (2021-09-09)

### Bug Fixes

* few minor fixes on plugin with menus ([#636](https://github.com/6pac/SlickGrid/issues/636)) ([4d93f52](https://github.com/6pac/SlickGrid/commit/4d93f52c66fab6c8d53e97d862ab29d367114f60))

* grid with Grouping, Row Select All shouldn't include grouping rows ([#635](https://github.com/6pac/SlickGrid/issues/635)) ([d634221](https://github.com/6pac/SlickGrid/commit/d63422159e5f484e003275a9a29de4f2233c9cda))

### Features

* make `onBeforePagingInfoChanged` cancellable ([#634](https://github.com/6pac/SlickGrid/issues/634)) ([5fa4d8c](https://github.com/6pac/SlickGrid/commit/5fa4d8c3dfc8150f8e9525f5a5b2c1905b250bb5)), closes [#625](https://github.com/6pac/SlickGrid/issues/625)

## [2.4.39](https://github.com/6pac/SlickGrid/compare/2.4.38...2.4.39) (2021-09-03)

### Bug Fixes

* use Header Menu width (instead of minWidth) to align right ([#624](https://github.com/6pac/SlickGrid/issues/624)) ([beef51f](https://github.com/6pac/SlickGrid/commit/beef51f6b9bf0111116e87b4bd5e57111444ee19))

* use tooltip from header menu options is the correct location ([#626](https://github.com/6pac/SlickGrid/issues/626)) ([44fe869](https://github.com/6pac/SlickGrid/commit/44fe86924970d1b5ad3ab3380ca17926604c7db0))

### Features

* add `command` (execute/undo) to `onCellChange` event ([#622](https://github.com/6pac/SlickGrid/issues/622)) ([dc9f2e1](https://github.com/6pac/SlickGrid/commit/dc9f2e1e18fa05f843f9d3fdeef452784e838186))

* add `onBeforeSort` to optionally cancel `onSort` ([3a1202a](https://github.com/6pac/SlickGrid/commit/3a1202a42b1580a54a66b87ded6dd76090f3ea44))

* add `previousSortColumns` to `onSort` and `onBeforeSort` ([#633](https://github.com/6pac/SlickGrid/issues/633)) ([115367f](https://github.com/6pac/SlickGrid/commit/115367fc2b836efee3b7c85930b7348cdaa46026))

* add new event `onBeforeSetColumns` ([#625](https://github.com/6pac/SlickGrid/issues/625)) ([9c3ce51](https://github.com/6pac/SlickGrid/commit/9c3ce51eb22423cba252bc75de1d6b930c55f2a2))

## [2.4.38](https://github.com/6pac/SlickGrid/compare/2.4.37...2.4.38) (2021-06-25)

### Bug Fixes

* Grid Menu grid options should be passed by reference ([#619](https://github.com/6pac/SlickGrid/issues/619)) ([7c21d0f](https://github.com/6pac/SlickGrid/commit/7c21d0f5cea93d8b13576e9befa8d53df6c20bab)), closes [#615](https://github.com/6pac/SlickGrid/issues/615)

## [2.4.37](https://github.com/6pac/SlickGrid/compare/2.4.36...2.4.37) (2021-06-25)

### Bug Fixes

* broken UI when loading grid from hidden div/tab ([#618](https://github.com/6pac/SlickGrid/issues/618)) ([2ba2007](https://github.com/6pac/SlickGrid/commit/2ba2007ee7a4c1e0878badd9066c0b84ead5683e))

* **plugin:** only check override if we can move row in first place ([#613](https://github.com/6pac/SlickGrid/issues/613)) ([2ffccc6](https://github.com/6pac/SlickGrid/commit/2ffccc62ea50cc19c697e404e8ac553606b7b9b5))

### Features

* add filtered item count ([#616](https://github.com/6pac/SlickGrid/issues/616)) ([e72eae9](https://github.com/6pac/SlickGrid/commit/e72eae9574405e8b998bdccdab651951d85e7145))

## [2.4.36](https://github.com/6pac/SlickGrid/compare/2.4.35...2.4.36) (2021-05-18)

### Bug Fixes

* `setOptions` should call `setOverflow` when changing frozenColumns ([#608](https://github.com/6pac/SlickGrid/issues/608)) ([4af8c72](https://github.com/6pac/SlickGrid/commit/4af8c721942fe0b827fadcaf250bb0d515c8c310))

* left frozen section shoudn't go over viewport width, fix [#473](https://github.com/6pac/SlickGrid/issues/473) ([#607](https://github.com/6pac/SlickGrid/issues/607)) ([f229917](https://github.com/6pac/SlickGrid/commit/f2299175c2e1e8d1ca5c63871dcc84e7ebf2ec1c))

## [2.4.35](https://github.com/6pac/SlickGrid/compare/2.4.34...2.4.35) (2021-05-09)

### Bug Fixes

* deactivate edit controller shouldn't throw when active is null ([#604](https://github.com/6pac/SlickGrid/issues/604)) ([28f44a3](https://github.com/6pac/SlickGrid/commit/28f44a389d950fa5a7cec42947e518e556071766))

* get viewport node by specified row and column like canvas ([#601](https://github.com/6pac/SlickGrid/issues/601)) ([4edcca2](https://github.com/6pac/SlickGrid/commit/4edcca2681e9e602a19a6d927819caa1646ecc14))

### Features

* add onColumnsResizeDblClick event to adding new resize extras ([#605](https://github.com/6pac/SlickGrid/issues/605)) ([d270367](https://github.com/6pac/SlickGrid/commit/d270367dbdf1074747fdb3caa47ea29ae1ca094d))

## [2.4.34](https://github.com/6pac/SlickGrid/compare/2.4.33...2.4.34) (2021-04-09)

### Bug Fixes

* add preventDefault to optionally leave plugin menu open ([#589](https://github.com/6pac/SlickGrid/issues/589)) ([c7dfe45](https://github.com/6pac/SlickGrid/commit/c7dfe451dc0fd9415eeef30b517e2251a977c449)), closes [#582](https://github.com/6pac/SlickGrid/issues/582)

### Features

* add better error message when throwing ([#599](https://github.com/6pac/SlickGrid/issues/599)) ([4bac2f8](https://github.com/6pac/SlickGrid/commit/4bac2f89acfa0603283316d42d19403972b76a5d))

* add target to `onBeforeEditCell` ([#594](https://github.com/6pac/SlickGrid/issues/594)) ([e06f1a2](https://github.com/6pac/SlickGrid/commit/e06f1a2350a5fe1ce023bde7c15551ceac67f424))

* expose `reRenderColumns` as public method ([#583](https://github.com/6pac/SlickGrid/issues/583)) ([3f6e7d7](https://github.com/6pac/SlickGrid/commit/3f6e7d785bcad99d30017b593a873766011e00d1))

## [2.4.33](https://github.com/6pac/SlickGrid/compare/2.4.32...2.4.33) (2021-02-02)

### Features

* add getItemsCount function to DataView & update few npm packages ([#569](https://github.com/6pac/SlickGrid/issues/569)) ([19bf981](https://github.com/6pac/SlickGrid/commit/19bf98185211d2f226347c0e29e398b5432e3c98))

* add item count to data change handlers ([#570](https://github.com/6pac/SlickGrid/issues/570)) ([32e03d5](https://github.com/6pac/SlickGrid/commit/32e03d5a04b576e9e985b6a3321b82eb97ace3a9))

## [2.4.32](https://github.com/6pac/SlickGrid/compare/2.4.31...2.4.32) (2020-12-02)

### Bug Fixes

* add grid object to all Formatter calls ([#558](https://github.com/6pac/SlickGrid/issues/558)) ([8d957f1](https://github.com/6pac/SlickGrid/commit/8d957f159c5cb0ece7157f0f44b29a9630c64eb4))

* **editors:** make sure editor exist before trying to focus on it ([#554](https://github.com/6pac/SlickGrid/issues/554)) ([69a6b86](https://github.com/6pac/SlickGrid/commit/69a6b86badd31d2263a58fadd4145074d26a9194))

* remove mousewheel scroll handler when option is disable ([#557](https://github.com/6pac/SlickGrid/issues/557)) ([702c793](https://github.com/6pac/SlickGrid/commit/702c7930168425270968d5288075e88235ef085f))

* we should remove all event listeners when calling destroy ([#556](https://github.com/6pac/SlickGrid/issues/556)) ([708b070](https://github.com/6pac/SlickGrid/commit/708b07067f4505d734bb889fe2253809d82c02a1))

### Features

* add columnId to onColumnsChanged event ([#561](https://github.com/6pac/SlickGrid/issues/561)) ([319046e](https://github.com/6pac/SlickGrid/commit/319046e73e2d3e110ff7ac39279494c007214518))

* add enableMouseWheelScrollHandler option to allow dynamic load ([#555](https://github.com/6pac/SlickGrid/issues/555)) ([5077d31](https://github.com/6pac/SlickGrid/commit/5077d31a12636396e99c063f1a758d0e5919a57c))

## [2.4.31](https://github.com/6pac/SlickGrid/compare/2.4.30...2.4.31) (2020-11-14)

### Bug Fixes

* unsubscribe everything event & nullify DOM elements avoid detach elements ([#551](https://github.com/6pac/SlickGrid/issues/551)) ([e3f4961](https://github.com/6pac/SlickGrid/commit/e3f4961c8c8270ac6241a3644b9fad44d14ddc1f))

### Features

* **dataView:** add getAllSelectedItems function ([#544](https://github.com/6pac/SlickGrid/issues/544)) ([39707b8](https://github.com/6pac/SlickGrid/commit/39707b830b270ced2a26436a50092d5d81ebb615))

## [2.4.30](https://github.com/6pac/SlickGrid/compare/2.4.29...2.4.30) (2020-10-14)

### Bug Fixes

* **core:** we should never show vertical scroll on left frozen container ([#537](https://github.com/6pac/SlickGrid/issues/537)) ([aa42f8b](https://github.com/6pac/SlickGrid/commit/aa42f8bed290b00bc691cf14f8e5a17d3e43dabe))

* **resizer:** add flag to apply resize to grid container, default false ([#538](https://github.com/6pac/SlickGrid/issues/538)) ([beeb622](https://github.com/6pac/SlickGrid/commit/beeb622da3d0cbbe960b68e2f1aad4a28adeab96))

### Features

* **core:** add column object to onCellChange event ([#539](https://github.com/6pac/SlickGrid/issues/539)) ([0d9ee69](https://github.com/6pac/SlickGrid/commit/0d9ee691d9c95362c50b7c270ca459750f8c4bd0))

* **editors:** add all Editors instance refs to Composite Editor options ([#540](https://github.com/6pac/SlickGrid/issues/540)) ([2160f31](https://github.com/6pac/SlickGrid/commit/2160f315044ce9e31341715c20d8474b3a4ff9fe))

## [2.4.29](https://github.com/6pac/SlickGrid/compare/2.4.28...2.4.29) (2020-09-25)

### Bug Fixes

* **plugins:** Row Move icon formatter should have text property ([#535](https://github.com/6pac/SlickGrid/issues/535)) ([181c9d9](https://github.com/6pac/SlickGrid/commit/181c9d9dba3d774d8f9db3d6902af5fe9073c107))

### Features

* **core:** add a supressColumnSet on setOptions method ([#534](https://github.com/6pac/SlickGrid/issues/534)) ([e333c9d](https://github.com/6pac/SlickGrid/commit/e333c9df6ef4721d657411d77ec990a86eeb67a2))

* **plugins:** add "hidden" property to all plugins with menu items ([#532](https://github.com/6pac/SlickGrid/issues/532)) ([efc5608](https://github.com/6pac/SlickGrid/commit/efc56088290dbe61fa589d17d254b05fdff9eefd))

## [2.4.28](https://github.com/6pac/SlickGrid/compare/2.4.27...2.4.28) (2020-09-05)

### Features

* **editor:** add more functionalities to Composite Editor ([#530](https://github.com/6pac/SlickGrid/issues/530)) ([4a0996a](https://github.com/6pac/SlickGrid/commit/4a0996a89867b45638a91749cf0aa3578d810653))

## [2.4.27](https://github.com/6pac/SlickGrid/compare/2.4.26...2.4.27) (2020-07-26)

### Features

* **resizer:** add optional grid container to resize ([#523](https://github.com/6pac/SlickGrid/issues/523)) ([f0d73cf](https://github.com/6pac/SlickGrid/commit/f0d73cf7814ee2fac92835d9b0762500388f29a8))

## [2.4.26](https://github.com/6pac/SlickGrid/compare/2.4.25...2.4.26) (2020-07-25)

## [2.4.25](https://github.com/6pac/SlickGrid/compare/2.4.24...2.4.25) (2020-06-29)

### Bug Fixes

* **gridMenu:** Grid Menu wrong location changing from regular to frozen ([#513](https://github.com/6pac/SlickGrid/issues/513)) ([77f0d38](https://github.com/6pac/SlickGrid/commit/77f0d384cfcb7a5111fd909eb7aeb86a7aa6fe18))

* **grouping:** collapse all then expand sub-group, fixes [#512](https://github.com/6pac/SlickGrid/issues/512) ([#516](https://github.com/6pac/SlickGrid/issues/516)) ([fc2dfd7](https://github.com/6pac/SlickGrid/commit/fc2dfd7808e2860d5be873293628f04681f6960d))

* **plugin:** check options exist before getting prop ([#510](https://github.com/6pac/SlickGrid/issues/510)) ([4a1c0e5](https://github.com/6pac/SlickGrid/commit/4a1c0e5a826249a22a32f274a484d0db06598732))

## [2.4.24](https://github.com/6pac/SlickGrid/compare/2.4.23...2.4.24) (2020-05-23)

### Bug Fixes

* **core:** rollback PR [#497](https://github.com/6pac/SlickGrid/issues/497) which is now causing resize issue ([#503](https://github.com/6pac/SlickGrid/issues/503)) ([af948b1](https://github.com/6pac/SlickGrid/commit/af948b19d22427d24075f5ebfd7e7743908b4d3d))

* **gridMenu:** add "height" and "marginBottom" options ([#506](https://github.com/6pac/SlickGrid/issues/506)) ([8100ca1](https://github.com/6pac/SlickGrid/commit/8100ca10f54c085e6bb779a4deecb996c9970a9c))

* **resizer:** check for undefined option instead of fallback, fix [#504](https://github.com/6pac/SlickGrid/issues/504) ([#507](https://github.com/6pac/SlickGrid/issues/507)) ([4d70df7](https://github.com/6pac/SlickGrid/commit/4d70df7ac3a5a76759f019e796fd7b99d84e95f6))

## [2.4.23](https://github.com/6pac/SlickGrid/compare/2.4.22...2.4.23) (2020-05-19)

### Bug Fixes

* **core:** `resizeCanvas` should include preheader height, fixes [#493](https://github.com/6pac/SlickGrid/issues/493) ([#497](https://github.com/6pac/SlickGrid/issues/497)) ([af6151f](https://github.com/6pac/SlickGrid/commit/af6151fbb7098bc22adfa37a7ad28a1a7ce7c637))

* **gridMenu:** add missing "headerColumnValueExtractor" to Grid Menu & fix [#490](https://github.com/6pac/SlickGrid/issues/490) ([#491](https://github.com/6pac/SlickGrid/issues/491)) ([eec27b7](https://github.com/6pac/SlickGrid/commit/eec27b7be4c2e1aaa93e38293b39c9e82dc201d5))

* **npm:** remove certain files from npm, closes [#499](https://github.com/6pac/SlickGrid/issues/499) ([#501](https://github.com/6pac/SlickGrid/issues/501)) ([886641f](https://github.com/6pac/SlickGrid/commit/886641f58abeb50781e9cd3467c722667c1d7144))

* **picker:** ColumnPicker/GridMenu exclude hiden cols when forceFitCols ([#494](https://github.com/6pac/SlickGrid/issues/494)) ([a29eff1](https://github.com/6pac/SlickGrid/commit/a29eff1151e03d1153a15934da94a8ad27fefe14))

* **pickers:** ColumnPicker/GridMenu with 2 independent grids ([#500](https://github.com/6pac/SlickGrid/issues/500)) ([a7af294](https://github.com/6pac/SlickGrid/commit/a7af2940bbae589bf4a30db04be036717d3391eb))

* **plugin:** make sure from/to exist before getting values, ref [#488](https://github.com/6pac/SlickGrid/issues/488) ([#496](https://github.com/6pac/SlickGrid/issues/496)) ([62d2c14](https://github.com/6pac/SlickGrid/commit/62d2c148be0c914b68f0fa805d46ec2671804535))

## [2.4.22](https://github.com/6pac/SlickGrid/compare/2.4.21...2.4.22) (2020-05-06)

### Bug Fixes

* **plugin:** check usabilityOverride before accepting new position ([#485](https://github.com/6pac/SlickGrid/issues/485)) ([dc554f5](https://github.com/6pac/SlickGrid/commit/dc554f5eb585517f70ada637b38e90d287ed3aa1))

* **plugin:** Row Move Formatter should have empty text value ([#484](https://github.com/6pac/SlickGrid/issues/484)) ([e64c6c8](https://github.com/6pac/SlickGrid/commit/e64c6c8712f25103fc5f9ba4c2000cc3b2658e7b))

* **rowDetail:** use column id instead of item id ([#489](https://github.com/6pac/SlickGrid/issues/489)) ([fc3c3d1](https://github.com/6pac/SlickGrid/commit/fc3c3d189f0d04e926110a23a94e0e1375df782c))

### Features

* **animation:** add option to disable animation on all setVisibility fn ([#481](https://github.com/6pac/SlickGrid/issues/481)) ([a35c643](https://github.com/6pac/SlickGrid/commit/a35c643d20a5705ffecf68f0ecb8f886a049ba2a))

## [2.4.21](https://github.com/6pac/SlickGrid/compare/2.4.20...2.4.21) (2020-03-27)

### Bug Fixes

* **example:** fix the view source example link of new demo ([6ebe30d](https://github.com/6pac/SlickGrid/commit/6ebe30d077c047a2877bc93a0668ba863c1b2c47))

## [2.4.20](https://github.com/6pac/SlickGrid/compare/2.4.19...2.4.20) (2020-03-27)

### Bug Fixes

* **npm:** update Cypress to fix security warnings, fixes [#471](https://github.com/6pac/SlickGrid/issues/471) ([#472](https://github.com/6pac/SlickGrid/issues/472)) ([3a7ef63](https://github.com/6pac/SlickGrid/commit/3a7ef63cefeaa5f4b159f578aa4baa6c2a4075f6))

* **plugin:** remove unnecessary tooltip when checbox hidden ([#477](https://github.com/6pac/SlickGrid/issues/477)) ([e062f86](https://github.com/6pac/SlickGrid/commit/e062f863bec1dd2ffb8539aa1601740349ab22d4))

* **resize:** measure scrollbar from body instead of viewport, fixes  275 ([d705e15](https://github.com/6pac/SlickGrid/commit/d705e1528c002098695f23750cfd68c27549c81b))

### Features

* **plugins:** add ways to use all 3 plugins together, closes [#347](https://github.com/6pac/SlickGrid/issues/347) ([#474](https://github.com/6pac/SlickGrid/issues/474)) ([90ead54](https://github.com/6pac/SlickGrid/commit/90ead545e9a84292b07d510acc56718bf757edd3))

## [2.4.19](https://github.com/6pac/SlickGrid/compare/2.4.18...2.4.19) (2020-03-06)

### Bug Fixes

* **cellMenu:** stop event bubbling only on valid cell menu column ([e49a569](https://github.com/6pac/SlickGrid/commit/e49a569b4dc48b624eed386cba3f58691fac485d))

### Features

* **plugin:** create a new Resizer plugin for easier auto-resize ([4745158](https://github.com/6pac/SlickGrid/commit/4745158c45b545a5fe1e90c21ffa354c40554b0f))

### Reverts

* Revert "`title` only added if no `title` is already defined" ([89e71ec](https://github.com/6pac/SlickGrid/commit/89e71ec21282808a6be2c55f125f437589459c6b))

* Revert "`title` only added if no `title` is already defined" ([3088d74](https://github.com/6pac/SlickGrid/commit/3088d74c86bc38ac0fc51413ec40e747bd5989eb))

* Revert "Update README.md" ([fdbcf20](https://github.com/6pac/SlickGrid/commit/fdbcf2039aeabfb841e76c97132172168845dce3))

## [2.4.18](https://github.com/6pac/SlickGrid/compare/2.4.17...2.4.18) (2020-01-29)

### Features

* **menus:** add "onAfterMenuShow" event to all possible menu plugins ([c2474e5](https://github.com/6pac/SlickGrid/commit/c2474e5bdabb2782e8390724d5f46ed3cc491ed1))

* **paging:** add "onBeforePagingInfoChanged" to DataView and fix [#457](https://github.com/6pac/SlickGrid/issues/457) ([a59699a](https://github.com/6pac/SlickGrid/commit/a59699a06b0fee29524108718d04e062365c00e4))

* **selection:** add previousSelectedRows into "onSelectedRowsChanged" ([ce249a2](https://github.com/6pac/SlickGrid/commit/ce249a2ced30feb5821c3b3fc4287c32ffb8fa53))

## [2.4.17](https://github.com/6pac/SlickGrid/compare/2.4.16...2.4.17) (2020-01-10)

### Bug Fixes

* **drag:** make sure drag event are only for slickgrid, fixes [#239](https://github.com/6pac/SlickGrid/issues/239) ([e74d763](https://github.com/6pac/SlickGrid/commit/e74d76332f396ababd8e98ecbd25b6a12a6c657f))

* **example:** cell menu has typo in css stylesheet filename ([7ef5973](https://github.com/6pac/SlickGrid/commit/7ef597320d718c30c34dd5b3a7bb6d459c3eb077))

* **picker:** incorrect output for visibleColumns & fadeSpeed option ([#453](https://github.com/6pac/SlickGrid/issues/453)) ([0b5c0a2](https://github.com/6pac/SlickGrid/commit/0b5c0a260f5f2c5a69048be642737c6d7a49fb4c))

## [2.4.16](https://github.com/6pac/SlickGrid/compare/2.4.15...2.4.16) (2019-12-18)

### Features

* **menu:** add more functionalities to Header & Grid Menus ([#452](https://github.com/6pac/SlickGrid/issues/452)) ([3fe41fb](https://github.com/6pac/SlickGrid/commit/3fe41fbbb743907f878b2d1fae000fd9a41706a7))

* **menu:** add new plugins - ContextMenu & CellContextMenu ([#449](https://github.com/6pac/SlickGrid/issues/449)) ([db999dc](https://github.com/6pac/SlickGrid/commit/db999dcdc83112195bbb01d29b1988584a278d1f))

## [2.4.15](https://github.com/6pac/SlickGrid/compare/2.4.14...2.4.15) (2019-12-08)

### Bug Fixes

* **gridMenu:** menu at wrong place when using Frozen Col 0, fixes [#436](https://github.com/6pac/SlickGrid/issues/436) ([7bd6f27](https://github.com/6pac/SlickGrid/commit/7bd6f27b6a5692c7d97a1fffcb6fd06bb93e02ee))

* **gridMenu:** Menu should work with Frozen Col 0, fixes [#436](https://github.com/6pac/SlickGrid/issues/436) ([5b9607f](https://github.com/6pac/SlickGrid/commit/5b9607ffb1f9b34bb54cc7afffa1f73c150a8bbd))

* **rowDetail:** work with DataView custom "id" property name, fixes [#420](https://github.com/6pac/SlickGrid/issues/420) ([9c4fbad](https://github.com/6pac/SlickGrid/commit/9c4fbadaaf8503eed033485c33727a35ac5168c6))

## [2.4.14](https://github.com/6pac/SlickGrid/compare/2.4.13...2.4.14) (2019-09-16)

## [2.4.13](https://github.com/6pac/SlickGrid/compare/2.4.12...2.4.13) (2019-08-30)

### Features

* **cypress:** add Cypress E2E Grid Menu full test suite ([bd39e58](https://github.com/6pac/SlickGrid/commit/bd39e585f52d403750326aee449665691edf0c78))

* **cypress:** update to latest version of Cypress ([102aca7](https://github.com/6pac/SlickGrid/commit/102aca7303437b5a5f36090bf0743e751d728c14))

* **gridState:** add a new Grid State plugin with example ([bcb9c92](https://github.com/6pac/SlickGrid/commit/bcb9c92cefca07634204324686489f1fefd06ad9))

## [2.4.12](https://github.com/6pac/SlickGrid/compare/2.4.11...2.4.12) (2019-08-28)

## [2.4.11](https://github.com/6pac/SlickGrid/compare/2.4.10...2.4.11) (2019-07-31)

### Bug Fixes

* **build:** fixes a parsing issue found while builing Aurelia-Slickgrid ([645325d](https://github.com/6pac/SlickGrid/commit/645325d6314b9dfc2589b8f272891708425b7eb9))

* **example:** remove unused deleted grid option ([4572d07](https://github.com/6pac/SlickGrid/commit/4572d07dc038ececfcfc3c06d5005e04a5341d50))

* **header:** remove all showColumnLabels and replace by showColumnHeader ([7112fd4](https://github.com/6pac/SlickGrid/commit/7112fd4308c51c88e12e6e702d3aab5067056e1a))

* **license:** use a more standard naming format, closes [#390](https://github.com/6pac/SlickGrid/issues/390) ([fe3e38b](https://github.com/6pac/SlickGrid/commit/fe3e38bd1fe5c01dfee3453637046a00401a86c2))

* **picker:** column exclude from ColumnPicker, GridMenu caussing issue ([#402](https://github.com/6pac/SlickGrid/issues/402)) ([56f6724](https://github.com/6pac/SlickGrid/commit/56f6724a10378608485ceba721d0629250f2b48a)), closes [#399](https://github.com/6pac/SlickGrid/issues/399)

* **scrollbar:** horizontal was hidden because of showColumnLabels ([ceded1b](https://github.com/6pac/SlickGrid/commit/ceded1b737764394e8c58965fe88400c550c722b))

### Features

* **controls:** add updateAllTitles to controls ([a96c408](https://github.com/6pac/SlickGrid/commit/a96c4089c9b15dbb345019a917b93e681d7ff690))

* **e2e:** add Cypress to the project for E2E testing ([996dc7b](https://github.com/6pac/SlickGrid/commit/996dc7b7992db88d20839af7c85ee088d14a4f9d))

## [2.4.10](https://github.com/6pac/SlickGrid/compare/2.4.9...2.4.10) (2019-07-12)

## [2.4.9](https://github.com/6pac/SlickGrid/compare/2.4.8...2.4.9) (2019-06-09)

### Bug Fixes

* **event:** rollback commit 34ec867 to fix column resize is broken ([832d2ed](https://github.com/6pac/SlickGrid/commit/832d2edef06c1c170eb641169744ae6487585c13))

* **ie:** increase performance in IE, closes [#367](https://github.com/6pac/SlickGrid/issues/367) ([7408a11](https://github.com/6pac/SlickGrid/commit/7408a11d6c87b5c3375edf5564c76ef77f041416))

## [2.4.8](https://github.com/6pac/SlickGrid/compare/2.4.7...2.4.8) (2019-05-24)

### Bug Fixes

* **plugin:** Row Detail always show a scroll even when has enough space ([#370](https://github.com/6pac/SlickGrid/issues/370)) ([a0300f0](https://github.com/6pac/SlickGrid/commit/a0300f01ac2047a9b6829fa7db59a229946f000c))

### Features

* **columnPicker:** add columnDef option to exclude a column from picker ([2c38c59](https://github.com/6pac/SlickGrid/commit/2c38c59836d7624bf8cce47162de6463d73b5ae6))

* **gridMenu:** add columnDef option to exclude a column from grid menu ([d8df5d0](https://github.com/6pac/SlickGrid/commit/d8df5d0b564fadcf68c4bb6bb006900bb1ec9b9f))

* **gridMenu:** rename column field to # instead of Id ([b6f0b61](https://github.com/6pac/SlickGrid/commit/b6f0b61e0726302769839d7319f7e113905f347c))

* **rowDetail:** add option "singleRowExpand" ([bfe6512](https://github.com/6pac/SlickGrid/commit/bfe6512b3dc6c5ea2585661bd134dff56ec335b0)), closes [#194](https://github.com/6pac/SlickGrid/issues/194)

## [2.4.7](https://github.com/6pac/SlickGrid/compare/2.4.6...2.4.7) (2019-04-17)

## [2.4.6](https://github.com/6pac/SlickGrid/compare/2.4.5...2.4.6) (2019-04-07)

### Bug Fixes

* **autoHeight:** horizontal scroll not showing when needed, fixes [#356](https://github.com/6pac/SlickGrid/issues/356) ([31dc311](https://github.com/6pac/SlickGrid/commit/31dc311156d0ccc4003782c9e54d2b7ed271a3d9))

* **autoheight:** updateRowCount shouldn't set virtual height, fixes [#364](https://github.com/6pac/SlickGrid/issues/364) ([8c39435](https://github.com/6pac/SlickGrid/commit/8c39435792cd571709f58cf6919bfa457a3eef51)), closes [#209](https://github.com/6pac/SlickGrid/issues/209)

* **examples:** Select2 examples have some glitches ([#361](https://github.com/6pac/SlickGrid/issues/361)) ([879d918](https://github.com/6pac/SlickGrid/commit/879d918d4f521f47c35ff4b84b8d84d1dcaba1a4))

* **rowDetail:** override formatter, don't use global grid instance ([cde548d](https://github.com/6pac/SlickGrid/commit/cde548d918716c38e22968f9d05460674ad30837))

### Features

* **checkbox:** add possibility to override directly from plugin options ([72c951a](https://github.com/6pac/SlickGrid/commit/72c951a0c02ce9e02c9e41ff1b24a41c3059df1d))

## [2.4.5](https://github.com/6pac/SlickGrid/compare/2.4.4...2.4.5) (2019-03-24)

### Bug Fixes

* **update:** fix update an item id using DataView, closes [#353](https://github.com/6pac/SlickGrid/issues/353) ([e06fe06](https://github.com/6pac/SlickGrid/commit/e06fe06a7b2345366cee8a24a017984e6a2df688))

### Features

* **gridMenu:** add grid UID to the GridMenu control ([fd06af5](https://github.com/6pac/SlickGrid/commit/fd06af5bb2b210bd6eb7b1302cf6d017b4bd016f))

* **rowDetail:** add override method to know which row is expandable ([#351](https://github.com/6pac/SlickGrid/issues/351)) ([116addc](https://github.com/6pac/SlickGrid/commit/116addc1196739dbcc2c13a72c040626f1d8dee3))

## [2.4.4](https://github.com/6pac/SlickGrid/compare/2.4.3...2.4.4) (2019-03-02)

### Bug Fixes

* **cellSelection:** deep copy so we can use of shift+arrow, closes [#341](https://github.com/6pac/SlickGrid/issues/341) ([#348](https://github.com/6pac/SlickGrid/issues/348)) ([4ca6c6d](https://github.com/6pac/SlickGrid/commit/4ca6c6dd315326f90dd5d33c939f20a820a2309c))

### Features

* **selectable:** add override method to know which row is selectable ([#346](https://github.com/6pac/SlickGrid/issues/346)) ([f30bf6f](https://github.com/6pac/SlickGrid/commit/f30bf6fc99fd48882e1d25441b63a791ec5bf19c))

## [2.4.3](https://github.com/6pac/SlickGrid/compare/2.4.2...2.4.3) (2019-02-09)

### Bug Fixes

* **examples:** simple button alignement fixes ([#335](https://github.com/6pac/SlickGrid/issues/335)) ([217365e](https://github.com/6pac/SlickGrid/commit/217365e3553aaadb6096661c226e220c84d3bdd4))

* **overflow-scrolling:** remove old patch now unnecessary, closes [#332](https://github.com/6pac/SlickGrid/issues/332) ([fcab948](https://github.com/6pac/SlickGrid/commit/fcab94855a55855cc1b31a94b7435d8ce482b559))

* **selection:** copy text selection now working ([#333](https://github.com/6pac/SlickGrid/issues/333)) ([692785a](https://github.com/6pac/SlickGrid/commit/692785ac23c11d0fc0fa1b2a8749dcb07a106092))

* **selector:** cell range selector was not working when at bottom ([#331](https://github.com/6pac/SlickGrid/issues/331)) ([dcf8194](https://github.com/6pac/SlickGrid/commit/dcf8194267e72b8d808515a127e656ef0ea62381))

* **selector:** cell selector throws error in console when no scroll ([#337](https://github.com/6pac/SlickGrid/issues/337)) ([aa54eae](https://github.com/6pac/SlickGrid/commit/aa54eae0623d74d4cb1fda8d4b7e2133c220eb77))

* **selector:** cell selector throws error in console when no scroll ([#338](https://github.com/6pac/SlickGrid/issues/338)) ([beaa586](https://github.com/6pac/SlickGrid/commit/beaa5863b05833b407b26aa108c461be44999b62))

### Features

* **formatter:** add toolTip to Formatter with extended object ([4db4433](https://github.com/6pac/SlickGrid/commit/4db443398a15f66247f27fa18b1eaaeb0cbeaf55))

## [2.4.2](https://github.com/6pac/SlickGrid/compare/2.4.1...2.4.2) (2019-01-20)

### Features

* **divider:** add divider option to Grid Menu & Column Header Menu ([85b57b1](https://github.com/6pac/SlickGrid/commit/85b57b14d1929c1fbd4db6a08b3211acbe3f615f))

## [2.4.1](https://github.com/6pac/SlickGrid/compare/2.4.0...2.4.1) (2018-12-23)

# [2.4.0](https://github.com/6pac/SlickGrid/compare/2.3.23...2.4.0) (2018-12-23)

### Bug Fixes

* **gridmenu:** should be using grid UID for menu independence ([#305](https://github.com/6pac/SlickGrid/issues/305)) ([443d68d](https://github.com/6pac/SlickGrid/commit/443d68d18283e91d7b1c2bb3403801d7e95b3e9d))

* **gridmenu:** should be using grid UID for menu independence ([#305](https://github.com/6pac/SlickGrid/issues/305)) ([c012add](https://github.com/6pac/SlickGrid/commit/c012addc66a990c57a0c177da6a8c3237c33c678))

### Features

* **checkbox:** add way to show Checbox Selector in Filter Row ([27cbbca](https://github.com/6pac/SlickGrid/commit/27cbbca87b0736edd8364938bfa614666ee23ae3))

* **demo:** add demo for testing grid.autosizeColumns fn, ref [#264](https://github.com/6pac/SlickGrid/issues/264) ([d747468](https://github.com/6pac/SlickGrid/commit/d747468d33997867a6ad90941e106e489e62db4c))

* **grouping:** add caller/originator to updateGroupBy ([7807ef0](https://github.com/6pac/SlickGrid/commit/7807ef037e787d64bc77c1e68b0268b4bf32d9a1))

* **grouping:** add caller/originator to updateGroupBy ([70a25c5](https://github.com/6pac/SlickGrid/commit/70a25c59625f10bb021ecf3e73364d6aba5a3133))

* **picker:** Column Picker expose init to use by translation ([7ea5375](https://github.com/6pac/SlickGrid/commit/7ea5375247b01977a8d81d11ba6937a973a264a4))

## [2.3.23](https://github.com/6pac/SlickGrid/compare/2.3.22...2.3.23) (2018-12-08)

## [2.3.22](https://github.com/6pac/SlickGrid/compare/2.3.21...2.3.22) (2018-12-08)

### Features

* **checkbox:** add way to show Checbox Selector in Filter Row ([f806ad0](https://github.com/6pac/SlickGrid/commit/f806ad0f14d8c754108d14f80c60bbd3e4d5b6ca))

* **demo:** add demo for testing grid.autosizeColumns fn, ref [#264](https://github.com/6pac/SlickGrid/issues/264) ([3d2ef21](https://github.com/6pac/SlickGrid/commit/3d2ef21a95130a5cccef8b649f584f7b6572b885))

## [2.3.21](https://github.com/6pac/SlickGrid/compare/2.3.20...2.3.21) (2018-07-26)

## [2.3.20](https://github.com/6pac/SlickGrid/compare/2.3.19...2.3.20) (2018-07-20)

### Features

* **picker:** Column Picker expose init to use by translation ([6fc6eea](https://github.com/6pac/SlickGrid/commit/6fc6eea9128ef526492b01dd84589e674ff40b6f))

## [2.3.19](https://github.com/6pac/SlickGrid/compare/2.3.18...2.3.19) (2018-05-18)

### Bug Fixes

* **gridMenu:** GridMenu with multiple grids & event leak ([ce0af41](https://github.com/6pac/SlickGrid/commit/ce0af41f540df361c164fb9acebcf589c192a98b))

## [2.3.18](https://github.com/6pac/SlickGrid/compare/2.3.17...2.3.18) (2018-05-12)

### Features

* expose grid in groupitemmetadataprovider ([4c9b501](https://github.com/6pac/SlickGrid/commit/4c9b5016bc2ce08cdded72e4eff0053ec0b1f7bd))

### Reverts

* Revert "fix issue #68 editor with activeRow selection" ([5d9e444](https://github.com/6pac/SlickGrid/commit/5d9e444c49c49753664d711d43567bf40bab4d8f)), closes [#68](https://github.com/6pac/SlickGrid/issues/68)

## [2.3.17](https://github.com/6pac/SlickGrid/compare/2.3.16...2.3.17) (2018-03-08)

## [2.3.16](https://github.com/6pac/SlickGrid/compare/2.3.15...2.3.16) (2018-03-04)

## [2.3.15](https://github.com/6pac/SlickGrid/compare/2.3.14...2.3.15) (2018-02-27)

### Features

* **headerMenu:** autoAlign left if header drop menu is outside viewport ([b8793f6](https://github.com/6pac/SlickGrid/commit/b8793f6eeac714e397875b027e016869a3235d4b))

* **headerMenu:** move the CSS min-width into plugin code ([0a245fa](https://github.com/6pac/SlickGrid/commit/0a245fafb303907ac5d28211cb9b6d95cb449ade))

## [2.3.14](https://github.com/6pac/SlickGrid/compare/2.3.13...2.3.14) (2018-02-27)

## [2.3.13](https://github.com/6pac/SlickGrid/compare/2.3.12...2.3.13) (2018-02-21)

## [2.3.12](https://github.com/6pac/SlickGrid/compare/2.3.11...2.3.12) (2017-12-15)

## [2.3.11](https://github.com/6pac/SlickGrid/compare/2.3.10...2.3.11) (2017-12-10)

## [2.3.10](https://github.com/6pac/SlickGrid/compare/2.3.9...2.3.10) (2017-11-07)

## [2.3.9](https://github.com/6pac/SlickGrid/compare/2.3.8...2.3.9) (2017-11-06)

## [2.3.7](https://github.com/6pac/SlickGrid/compare/2.3.6...2.3.7) (2017-06-13)

## [2.3.5](https://github.com/6pac/SlickGrid/compare/2.3.4...2.3.5) (2017-04-21)

## [2.3.4](https://github.com/6pac/SlickGrid/compare/2.3.3...2.3.4) (2016-11-28)

## [2.3.3](https://github.com/6pac/SlickGrid/compare/2.3.2...2.3.3) (2016-11-24)

### Reverts

* Revert "Added clearItems method to dataview" ([8bc60de](https://github.com/6pac/SlickGrid/commit/8bc60de9e4b048209c6ed47e660cb4cb52b2dae5))

## [2.3.2](https://github.com/6pac/SlickGrid/compare/2.3.1...2.3.2) (2016-08-22)

## [2.3.1](https://github.com/6pac/SlickGrid/compare/2.3.0...2.3.1) (2016-08-19)

## [2.2.6](https://github.com/6pac/SlickGrid/compare/2.2.5...2.2.6) (2016-02-03)

## [2.2.5](https://github.com/6pac/SlickGrid/compare/2.2.4...2.2.5) (2015-09-30)

## [2.2.4](https://github.com/6pac/SlickGrid/compare/2.2.3...2.2.4) (2015-06-02)

## [2.2.3](https://github.com/6pac/SlickGrid/compare/2.2.2...2.2.3) (2015-06-02)

## [2.2.2](https://github.com/6pac/SlickGrid/compare/2.2.1...2.2.2) (2015-03-24)

## [2.2.1](https://github.com/6pac/SlickGrid/compare/2.2.0...2.2.1) (2015-03-17)

# [2.2.0](https://github.com/6pac/SlickGrid/compare/2.1.0...2.2.0) (2015-03-12)

## [2.0.1](https://github.com/6pac/SlickGrid/compare/1.4.3...2.0.1) (2012-04-14)

## [1.4.3](https://github.com/6pac/SlickGrid/compare/1.4.1...1.4.3) (2010-11-05)

## [1.4.1](https://github.com/6pac/SlickGrid/compare/1.3.2...1.4.1) (2010-08-23)

## 1.3.2 (2010-05-18)