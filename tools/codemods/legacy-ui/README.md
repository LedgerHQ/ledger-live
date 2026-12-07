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

`ScrollListContainer` is never converted: it builds `data` and `renderItem` from its `children`, so renaming it would render an empty list. It is reported as `children-as-items`.

## Report

`transform(source, { recipes, fileName })` is pure and returns `{ code, report }`. Each entry of `report.converted` is one converted element. Each entry of `report.leftInPlace` is one prop or reference that was not converted, with a reason and an action:

- `kept`: the whole element is untouched. Reasons: `spread`, `styled-wrapper`, `style-and-system-prop`, `color`, `unlisted-prop`, `non-jsx-reference`, `props-type-import`, `children-as-items`, `name-conflict`, `gap-unverified`.
- `moved-to-style`: the element is converted and the literal went to `style` with its current value. Reasons: `off-scale`, `percent`, `auto`.

`prop` is the attribute name, `...` for a spread and `*` when the reason is about the element or the reference as a whole. Any prop with no row is `unlisted-prop` (default deny), including a space prop whose value is not a literal.

## Layout

- `src/scales.ts`: native-ui's index to px scales (`space`, `radii`) and their source. `test/scales.test.ts` fails when `libs/ui/packages/native/src/styles/theme.ts` changes.
- `src/rows.ts`: the props each row covers (`scroll-container`, `rn-passthrough`) and the space prop resolution.
- `src/recipes/`: one file per recipe. A new recipe adds its id to `RecipeId`, its rows to `RowId` and an entry to `RECIPES` in `src/recipes.ts`, naming the components it handles and the rows it accepts (`rowOf(prop, rows)`); it asks `plan.bindDefault(module, name)` for the imports it needs. `transform` does not change. `transform` reports the props type imports once per file.
- `test/fixtures/<row-or-reason>/<case>/{input,expected}.tsx` and `report.json`: one case per row and per reason. Each `.tsx` is a self-contained module that exports `Fixture`.

## Constraints

- **TypeScript only, no build step.** The engine, the CLI and the config files are `.ts` and run by Node through its native type stripping: relative imports carry the `.ts` extension and only erasable syntax is allowed (`erasableSyntaxOnly`). The one exception is the test files, which Jest compiles with `@swc/jest`.
- **`typescript` must be the JS API build.** The engine calls the compiler API, so the catalog alias `typescript` (`@typescript/typescript6`) is required. `@typescript/native` (TypeScript 7) has no JS API and cannot replace it.
- **Standalone Jest.** `jest.config.ts` is a plain Node-environment config that does not use `@support/jest`.

## Test

```sh
pnpm exec nx run @tools/legacy-ui-codemod:test
```

CI runs it on every pull request in the Monorepo Checks job.
