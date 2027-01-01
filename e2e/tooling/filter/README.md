# e2e/tooling/filter

CI-time helpers (Node CLIs, run from the **repo root** by the E2E GitHub workflows)
that build and present the Playwright/Detox test filter. These are **not** imported by
the test runtime (specs, page objects, fixtures) — they run inside GitHub Actions only.

> Just want to filter a workflow run? See the user guide:
> [`test-filter-guide.md`](./test-filter-guide.md). This README covers the internals.

| File                 | Role                                                                                                                                                                                                                                                                                                                                                       |
| -------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `escaping.mjs`       | Single source of truth for the filter grammar: splits patterns on separators (`\|` / `,`) that are not backslash-escaped and is odd-backslash aware, defines the Playwright leaf anchor `(?!\s[^@])`, and unescapes regex-literal characters (`unescapeLiteral`) for display.                                                                               |
| `resolve.mjs`        | Resolves the workflow `test_filter` input into a Playwright/Mobile grep string (expands `@generic-coin-framework`, applies `@smoke`, warns on zero matches). The zero-match check mirrors the target runner (`--runner mobile\|playwright`): detox reuses `selectSpecs.filterTestFiles` (path + `@`-tag), playwright matches a regex over spec path/content. On desktop it also emits `test_count`, the `test()` calls in the matched specs (a spec also matches through the helpers it imports), left empty when any matched spec builds titles at runtime, repeats code, declares a named function or imports a helper that declares tests, or when a filter alternative matches no spec (it can only hit a runtime-built title), which `test-ui-e2e-only-desktop.yml` uses to start fewer than 4 shards (empty means keep 4). |
| `generatedTags.mjs`  | Vocabulary of tags the specs attach at **runtime** (`buildTags`): currency ids + families (from `domain/entity/currency-crypto/src/currencies/*.ts`) and the device tags (from `e2e/desktop/tests/utils/tagsUtils.ts`). Lets the playwright zero-match check downgrade "matched 0 specs" to a notice for a valid-but-unobservable tag, while a real typo still warns. |
| `teamSpecs.mjs`      | Maps every spec to the team(s) that own it by reading the `Team.<MEMBER>` references and `coinTeamOwner` calls the specs already carry (`ownedBy()` or `teamOwner` on desktop, `setTeamOwner()` on mobile). `coinTeamOwner` counts as both BST and Coin-integration. **Additive**: ownership is per-*test*, so a spec's own references are unioned with those of the runner/registrar it imports — the `newSendFlow.tx.spec.ts` registrar picks each entry's owner with `coinTeamOwner`, so the spec genuinely has both BST and Coin-integration owners. Over-selecting a shared spec is safe; dropping one loses coverage silently. Expands a team into anchored spec basenames (playwright) or repo-relative path needles (detox). Owns `TEAM_SLUGS`, duplicated from `libs/live-e2e-shared/src/enum/Team.ts` because the mobile job sparse-checks-out `e2e/tooling/filter` but not `libs/`. |
| `selectSpecs.mjs`    | Selects which Detox spec files a mobile E2E run executes for a filter — matches a spec by its path or a declared `@` tag (never raw file text). Consumed by `e2e/mobile/scripts/shard-tests.mjs`.                                                                                                                                                          |
| `format-summary.mjs` | Renders a resolved filter as a readable Markdown bullet list for the "Workflow Context" job summary.                                                                                                                                                                                                                                                       |

## Zero-match check

`resolve.mjs` warns when a filter selects nothing, but the two runners are not equally
knowable ahead of the run:

- **detox** — the check *is* the runner's own selection logic (`selectSpecs.filterTestFiles`),
  so a 0-match is a real empty run. It warns, and when the whole selection is empty the resolve
  step fails with `E2E selection is empty`: otherwise every test job would be skipped and the run
  would end green.
- **playwright** — the check only approximates `--grep` with a regex over spec path/content, so
  it cannot see tags that `buildTags({ currencyId })` derives at collection time (`@cardano`,
  `@family-cardano`, the device tags). For those, `resolve.mjs` emits a `::notice` ("not
  statically verifiable") instead of a misleading `::warning`. A tag that is *not* in the
  vocabulary (a typo such as `@cardanoo`) still warns.

## Two outputs

`resolve.mjs --github-output` emits **two** keys, and the distinction matters:

- **`filter`** — the resolved *pattern* string. Unchanged in meaning, and on mobile it is also
  the `INPUTS_TEST_FILTER` contract that several specs read as `.includes("@smoke")`.
- **`runner_filter`** — what the runner actually selects with: the zero-width conjunct grep
  string on desktop, the intersected spec list on detox.

With no team selected the two are **byte-identical**, which is what keeps every existing
dispatch, scheduled run and external caller behaving exactly as before.

The desktop conjunct relies on the composite's own wrapper
(`"$device.*(RESOLVED)|(RESOLVED).*$device"`): a zero-width `RESOLVED` matches at position 0,
so the second alternative evaluates every lookahead against the whole grep title and then
requires the device tag — a true AND, with no change to the composite.

## Usage

```bash
# Resolve a filter (used by the e2e workflows)
node e2e/tooling/filter/resolve.mjs --input "@bitcoin,@family-evm" --smoke-tests false --check-dir e2e/desktop/tests --runner playwright
node e2e/tooling/filter/resolve.mjs --input "@bitcoin,@family-evm" --smoke-tests false --check-dir e2e/mobile/specs --runner mobile

# Resolve with a team (AND), emitting both keys for $GITHUB_OUTPUT
node e2e/tooling/filter/resolve.mjs --input "@bitcoin" --team bst --check-dir e2e/mobile/specs --runner mobile --github-output

# List the teams and how many specs each owns
node e2e/tooling/filter/resolve.mjs --list-teams --check-dir e2e/desktop/tests --runner playwright

# Format a resolved filter for the job summary
node e2e/tooling/filter/format-summary.mjs "$RESOLVED_FILTER"
```

## Tests

`resolve.test.mjs` pins the desktop `test_count` rules (`node --test`, no install). CI runs them in
the "E2E Tooling Checks" job with the other `scope:e2e-tooling` projects:

```bash
pnpm --filter @ledgerhq/e2e-test-filter test
```

The scripts themselves still run with plain `node`: the workflows call them before `pnpm install`.

## Keep in sync

`tools/actions/composites/get-failed-tests-summary/action.yml` re-implements the same
escape set and the `(?!\s[^@])` anchor in `jq`/bash to emit the rerun filter. Any change to
the grammar in `escaping.mjs` must be mirrored there (and vice versa).

A generated pattern never contains a literal space: it spells it `\s`. When the filter has no
`|` (a rerun of one test), `resolve.mjs` and `run-e2e-playwright-tests` split on spaces, so a
space inside a title would turn one test into OR alternatives. `resolve.mjs` still rewrites
patterns ending in the old `(?! [^@])` anchor, which older run summaries print.

That escaping applies to the **playwright** pattern only (`--grep` is a regex). The **detox**
pattern is emitted as raw spec basenames, because `selectSpecs.mjs` matches specs by literal
substring — regex-escaping a basename there would stop it from matching its own path.
