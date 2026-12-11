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
- `src/recipes/`: one file per recipe. A new recipe adds its id to `RecipeId`, its rows to `RowId` and an entry to `RECIPES` in `src/recipes.ts`, naming the components it handles and the rows it accepts (`rowOf(prop, rows)`); it asks `plan.bindDefault(module, name)` or `plan.bindNamed({ module, imported, locals, releasing })` for the imports it needs. `transform` does not change. `transform` reports the props type imports once per file.
- `test/fixtures/<row-or-reason>/<case>/{input,expected}.tsx` and `report.json`: one case per row and per reason. Each `.tsx` is a self-contained module that exports `Fixture`. A case may add `recipes.json`, a JSON array of recipe ids to run (default `["scroll-container"]`); the `box-flex` cases all carry `["box-flex"]`. `test/helpers/cases.ts` reads it. The `box-flex` fixtures import `@ledgerhq/lumen-ui-rnative` but only as text, nothing resolves it.

## Where the Lumen values come from

`test/tokens.test.ts` checks the token tables against the installed Lumen, with a plain Node process (`test/helpers/lumen.ts`) because Jest cannot load an ES module of `node_modules`:

- Spacings and border radii: `ledgerLiveThemes.light.spacings` and `ledgerLiveThemes.light.borderRadius` from the public entry of `@ledgerhq/lumen-design-core`, a devDependency of the tool.
- Negative margin tokens (`-s8`): `test/lumenNegativeTokens.ts` is type-checked by `tsc -p tsconfig.lumen.json` (Bundler resolution, which the Lumen declarations need) against `LumenStyleSheetTheme["spacings"]` from `@ledgerhq/lumen-ui-rnative/styles`, a devDependency of the tool. A negated spacing token that Lumen drops fails `pnpm typecheck`.

## Constraints

- **TypeScript only, no build step.** The engine, the CLI and the config files are `.ts` and run by Node through its native type stripping: relative imports carry the `.ts` extension and only erasable syntax is allowed (`erasableSyntaxOnly`). The one exception is the test files, which Jest compiles with `@swc/jest`.
- **The parser runs in the TypeScript 7 native server.** `src/parse.ts` starts one `typescript/sync` API per process on first parse; the engine walks the tree with `typescript/ast`. Jest loads that ESM-only API with `--experimental-vm-modules`.
- **Standalone Jest.** `jest.config.ts` is a plain Node-environment config that does not use `@support/jest`.

## Test

```sh
pnpm exec nx run @tools/legacy-ui-codemod:test
```

CI runs it on every pull request in the Monorepo Checks job.
