# Legacy UI codemod

> [!CAUTION]
> **Status: UNSTABLE** In active development; later mobile phases add their recipes.

Moves the legacy mobile UI (`@ledgerhq/native-ui`) to its replacement and converts an element only when the result renders identically. Everything it leaves in place is reported with a reason.

The engine edits through the TypeScript compiler API with textual edits, so formatting and comments survive. There is no `jscodeshift` and no `ts-morph`. Dropping a converted component from an import removes that specifier only; a comment on the same line as the dropped specifier goes with it.

## Run

From the repository root:

```sh
pnpm --filter @tools/legacy-ui-codemod codemod -- --recipe <id> [--recipe <id>] [--write] <paths>
```

- `--recipe` is required and can be repeated: a run never applies a recipe nobody named.
- `<paths>` are files or directories, resolved against the directory `pnpm` was started from (`INIT_CWD`). Directories are walked for `.tsx`, `.jsx`, `.ts`, `.mts` and `.cts` files, declaration files excluded.
- Without `--write` the run is a dry run: it prints the report and the totals per reason, and writes nothing.
- The output is not formatted: format the changed files afterwards, for example with `pnpm exec oxfmt <paths>`.

The count of what is left before a ban is the total of `leftInPlace` in the dry run of the recipe on `apps/ledger-live-mobile/src`.

Recipes:

| Recipe | Does |
| --- | --- |
| `scroll-container` | native-ui `ScrollContainer` to reanimated `Animated.ScrollView`, space props moved to `style` |
| `box-flex` | native-ui `Box` and `Flex` to Lumen `Box` (`@ledgerhq/lumen-ui-rnative`), layout, spacing, offset and radius props moved to `lx` as tokens |

`box-flex` converts an element only when every prop has a row:

- `layout-passthrough`: `alignItems`, `flexDirection`, `justifyContent`, `alignSelf`, `position` and `overflow` take a string literal, or a conditional whose branches are string literals (a type assertion around either is allowed). An identifier, a call or an array stays in place: without types it may hold a responsive value, which `lx` does not read, and a JSX element inside the value would overlap the edit; `flex`, `zIndex` and `opacity` take a numeric literal only (native-ui reads them as CSS text, so `opacity="0.5"` and `flex={0}` do not render the same through `lx`), and `flex` must be above 0.
- `spacing-scale`, `offset-scale`, `radius-scale`: an integer literal on the native-ui scale becomes a Lumen token (`mt={3}` to `marginTop: "s8"`, a negative margin to `"-s8"`, `borderRadius={2}` to `"sm"`). `mx`, `my`, `px` and `py` become two longhand keys, so the style object keeps the keys native-ui writes.
- `rn-passthrough` and a few View props (`key`, `ref`, `onTouchEnd`): kept as they are. `style` is kept too, but an element with `style` and any system prop is left whole (`style-and-system-prop`): `style` wins over system props in native-ui and `lx` wins over `style` in Lumen.
- A literal off the scale (`mt={15}`, index 14, a negative padding or offset, `borderRadius={5}`), a `%` and `auto` move to `style` with the value native-ui renders. In `lx`, the scaled keys (margins, paddings, offsets, `borderRadius`) take tokens only; `flex`, `zIndex` and `opacity` take numeric literals.
- `rowGap` and `columnGap` stay in place (`gap-unverified`) until the equivalence harness settles how native-ui applies them. Colors, `width`, `height` and every other prop stay in place too.
- `Flex` and `Box` both become the Lumen `Box`. It is imported as `Box`, or as `LumenBox` when another `Box` is still declared in the file; when both names are taken the elements are left in place with `name-conflict`.

Each converted element is one entry of `report.converted`. Its `row` is the first of `layout-passthrough`, `spacing-scale`, `offset-scale`, `radius-scale`, `rn-passthrough` that the element used; a tag-only rename is `rn-passthrough`.

A test that mocks `@ledgerhq/native-ui` with its own `Flex` or `Box` stops mocking a component once the recipe moves it to Lumen. The codemod does not see the mock: list those tests (`jest.mock("@ledgerhq/native-ui"`) and check them per pull request.

`ScrollListContainer` is never converted: it builds `data` and `renderItem` from its `children`, so renaming it would render an empty list. It is reported as `children-as-items`.

## Report

`transform(source, { recipes, fileName })` is pure and returns `{ code, report }`. Each entry of `report.converted` is one converted element. Each entry of `report.leftInPlace` is one prop or reference that was not converted, with a reason and an action:

- `kept`: the whole element is untouched. Reasons: `spread`, `styled-wrapper`, `style-and-system-prop`, `color`, `unlisted-prop`, `non-jsx-reference`, `props-type-import`, `children-as-items`, `name-conflict`, `gap-unverified`.
- `moved-to-style`: the element is converted and the literal went to `style` with its current value. Reasons: `off-scale`, `percent`, `auto`.

`prop` is the attribute name, `...` for a spread and `*` when the reason is about the element or the reference as a whole. Any prop with no row is `unlisted-prop` (default deny), including a space prop whose value is not a literal.

## Layout

- `src/scales.ts`: native-ui's index to px scales (`space`, `radii`) and their source. `test/scales.test.ts` fails when `libs/ui/packages/native/src/styles/theme.ts` changes.
- `src/tokens.ts`: the native-ui index to Lumen token tables (spacing, offsets, which are the spacing table, and radius). Each entry records the native-ui index, the px, the Lumen token and the sources of both. `test/tokens.test.ts` walks every table against `src/scales.ts` and the installed Lumen, and fails on an entry without its sources.
- `src/reasons.ts`: the one table pairing each reason with its action (`moved-to-style` for `off-scale`, `percent`, `auto`, `kept` otherwise). Recipes pass only the reason.
- `src/rows.ts`: the props each row covers and the space, offset and radius resolution.
- `src/recipes/`: one file per recipe. A new recipe adds its id to `RecipeId`, its rows to `RowId` (and a suite for each to `test/equivalence/rows.test.tsx`, which fails to typecheck without it) and an entry to `RECIPES` in `src/recipes.ts`, naming the components it handles and the rows it accepts (`rowOf(prop, rows)`); it asks `plan.bindDefault(module, name)` or `plan.bindNamed({ module, imported, locals, releasing })` for the imports it needs. `transform` does not change. `transform` reports the props type imports once per file.
- `test/fixtures/<row-or-reason>/<case>/{input,expected}.tsx` and `report.json`: one case per row and per reason. Each `.tsx` is a self-contained module that exports `Fixture`. A case may add `recipes.json`, a JSON array of recipe ids to run (default `["scroll-container"]`); the `box-flex` cases all carry `["box-flex"]`. `test/helpers/readFixtureCases.ts` is the single walker, which outlives `harness/`: `test/helpers/cases.ts` and `harness/fixtures.ts` each pass it their own root, since only the root depends on the module system. The node suite reads the fixtures as text. The equivalence suite loads them as modules, so the `box-flex` fixtures resolve `@ledgerhq/lumen-ui-rnative` there.

## Where the Lumen values come from

`test/tokens.test.ts` checks the token tables against the installed Lumen, with a plain Node process (`test/helpers/lumen.ts`) because Jest cannot load an ES module of `node_modules`:

- Spacings and border radii: `ledgerLiveThemes.light.spacings` and `ledgerLiveThemes.light.borderRadius` from the public entry of `@ledgerhq/lumen-design-core`, a devDependency of the tool.
- Negative margin tokens (`-s8`): `test/lumenNegativeTokens.ts` is type-checked by `tsc -p tsconfig.lumen.json` (Bundler resolution, which the Lumen declarations need) against `LumenStyleSheetTheme["spacings"]` from `@ledgerhq/lumen-ui-rnative/styles`, a devDependency of the tool. A negated spacing token that Lumen drops fails `pnpm typecheck`.

## Constraints

- **TypeScript only, no build step.** The engine, the CLI and the config files are `.ts` and run by Node through its native type stripping: relative imports carry the `.ts` extension and only erasable syntax is allowed (`erasableSyntaxOnly`). The one exception is the test files, which Jest compiles with `@swc/jest`.
- **The parser runs in the TypeScript 7 native server.** `src/parse.ts` starts one `typescript/sync` API per process on first parse; the engine walks the tree with `typescript/ast`. Jest loads that ESM-only API with `--experimental-vm-modules`.
- **Standalone Jest, two suites.** `jest.config.ts` is a plain Node-environment config. `jest.equivalence.config.ts` is a React Native config on `@react-native/jest-preset`. Neither uses `@support/jest`: its core and features-flow presets stub React Native and Lumen RN, and the devtools preset does not fit `tools/`, its mocks not being exported.

## Equivalence harness

The harness proves on rendered output that a converted element looks the same. It renders `input.tsx` (native-ui, styled-components native) and `expected.tsx` (Lumen RN) of each fixture, walks the two host trees side by side and compares, for every host node, the flattened React Native style, the other props and the text children.

```sh
pnpm exec jest -c jest.equivalence.config.ts
```

- `harness/AppThemeProviders.tsx` renders under the app's theme inputs: the styled `ThemeProvider` with native-ui `defaultTheme` and `palettes.light`, then the Lumen `ThemeProvider` with `ledgerLiveThemes`. Re-check it when `apps/ledger-live-mobile/src/StyleProvider.tsx`, `apps/ledger-live-mobile/src/colors` or `features/platform/style/src/components/StyleProvider.native.tsx` changes. The app's own colour table is app code and is left out, so a native-ui style that reads a colour is not covered.
- `test/equivalence/rows.test.tsx`: one suite per `RowId`, running the fixtures whose `report.json` converts that row. `test/equivalence/tables.test.tsx`: one case per entry of the spacing, offset and radius tables, rendered with native-ui and with the `lx` that `resolveToken` returns, plus the values moved to `style`. `scrollContainer.test.tsx` renders `ScrollContainer` against `Animated.ScrollView` with reanimated. A Lumen bump or a theme change that moves a token fails these.
- `test/equivalence/canary.test.tsx` fails when the Lumen side keeps an `lx` prop instead of a resolved `style`, which is what a stubbed Lumen would do.
- `test/equivalence/lxRawNumber.test.tsx` compiles `harness/compileFixtures` with `tsc` and expects exactly one `TS2322`, a raw number in `lx`. The token control compiles.

### What is compared

Both sides go through `harness/normalize.ts` before they are compared:

- Shorthands are expanded on both sides: `margin`, `padding`, their `Horizontal` and `Vertical` forms, and `borderRadius` (native-ui sends the four corners, Lumen one value).
- React Native defaults are dropped: `display: "flex"`, `flexDirection: "column"`, `flexShrink: 0` (kept next to a negative `flex`, where it changes the layout), and `undefined` values.
- A positive `flex` is the same on both sides. native-ui sends layout through CSS text, so `flex={n}` becomes `flexGrow: n, flexShrink: 1, flexBasis: 0`, while React Native's `flex: n` is one value. Both are normalized to `flexGrow: n, flexBasis: 0`: with a zero basis the `flexShrink` has no effect, so the layout is the same. An explicit `flexGrow` or `flexBasis` in the same style wins over `flex`, as in Yoga, so it is kept and a difference in it is reported. A `flex` of 0 or below is not normalized and stays a real difference; the engine leaves it in place.

Host props other than `style` are compared as well, through `normalizeHostProps`: the same keys, primitive and object values deeply equal, function values matched by type only. Text children are compared by child index. Four things are left out of the prop compare:

- the layout attributes, which the style compare reads instead. React Native 0.86 lists them in `Libraries/NativeComponent/BaseViewConfig.ios.js` and `BaseViewConfig.android.js` as top-level valid attributes of a view: the margin and padding edges and shorthands, the offsets, `flex*`, alignment, `position`, `overflow`, `zIndex`, `opacity`, `display`, `aspectRatio`, `borderRadius`, the sizes and the gaps. The harness keeps its own copy of that list in `harness/normalize.ts`, independent of the engine rows. The style compare folds `style` and these top-level props in key order, and the last one to set a key wins, as in React Native's attribute payload. A raw prop that comes after `style` therefore overrides the resolved value in `style`;
- the native-ui space props (`m`, `p`, `mt` and the other `spacing-scale` keys), which styled-components forwards to the host and React Native ignores;
- `undefined` values and `horizontal: false`, the React Native default that native-ui `ScrollContainer` sets explicitly;
- `jestInlineStyle`, which reanimated adds under Jest.

A row or a table entry that is not identical is reported as `PLAN MISMATCH` with the entry. The fix is in the engine or in the plan, never in the harness.

### `rowGap` and `columnGap`

native-ui does not put `rowGap` and `columnGap` in the style. They reach the host `View` as top-level props, and `test/equivalence/gap.test.tsx` shows `rowGap: 4, columnGap: 8` there and not in the flattened style. A top-level `rowGap` does reach Yoga:

- `Libraries/NativeComponent/BaseViewConfig.ios.js` and `BaseViewConfig.android.js` of React Native 0.86 list `rowGap`, `columnGap` and `gap` among the top-level valid attributes of a view, next to `flex` and `paddingTop`.
- `ReactCommon/react/renderer/components/view/YogaStylableProps.cpp` reads the raw props `rowGap`, `columnGap` and `gap` into the Yoga style (`REBUILD_FIELD_YG_GUTTER`).

The value is in pixels, with no scale: `rowGap={4}` is 4px, where `mt={4}` is 12px. A conversion maps `rowGap={4}` to `s4`, not to the token of index 4. The test compares the host, whose top-level gap props the style compare folds in, against `lx={{ rowGap: "s4", columnGap: "s8" }}`, and checks the token of the same index differs. The engine keeps `gap-unverified`: the harness settles how native-ui applies the gaps, a recipe row for them is a separate change.

### Setup

- `babel.config.cjs` and the `transformIgnorePatterns` and `moduleNameMapper` of `jest.equivalence.config.ts` follow `apps/ledger-live-mobile`. The mocks in `__mocks__` are copies of the ones in `support/jest/devtools/mocks/` and of the app's worklets mock; update them when a Lumen bump adds a native peer.
- native-ui is consumed from source, so `@ledgerhq/icons-ui` must be built (`pnpm build:libs`, or the `^build` of Nx). It is a new dependency of the tool, removed with the legacy library in phase T11.
- `tsconfig.equivalence.json` maps `@ledgerhq/native-ui` and `@ledgerhq/native-ui/styles/index` to the stubs in `harness/types/*.d.ts`. Ten native-ui files import `src/...` bare, which only resolves through native-ui's own `paths`, and native-ui is removed in T11, so its source is not changed here. This is an accepted exception, not a design choice. The stubs and the two `paths` entries are deleted with native-ui in T11.
- Through the stubs, `tsc` does not check the props the harness gives native-ui: a prop native-ui does not accept is not caught by `tsc` here, and the render comparison is what catches it. Lumen RN is fully typed.

## Test

```sh
pnpm exec nx run @tools/legacy-ui-codemod:test
```

It runs the node suite, then the equivalence suite. CI runs it on every pull request in the Monorepo Checks job.
