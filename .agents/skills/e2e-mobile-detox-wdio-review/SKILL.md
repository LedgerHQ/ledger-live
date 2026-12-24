---
name: e2e-mobile-detox-wdio-review
description: Compare every Detox mobile e2e spec with its WDIO copy in e2e/mobile-v2 and rewrite e2e/mobile-v2/MIGRATION.md, a report of each spec's migration status. Reports only, never fixes. Use when asked to review, refresh or check the Detox to WDIO migration, before migrating an area of specs to WDIO, or after migrating one.
---

# Detox to WDIO diff-review

Produce `e2e/mobile-v2/MIGRATION.md`: one row per Detox spec, with its status. The words used here (Pair, Runner, Baseline SHA, Full check, Finding, the statuses) are defined in [the migration glossary](GLOSSARY.md).

**Report only.** Never edit a spec, a page object, a flow or a `userdata/` file. The only file this skill writes is `MIGRATION.md`. Do not commit it: the person who ran the skill decides.

## Invocation

```text
/e2e-mobile-detox-wdio-review [--full]
```

Without `--full`, a previous report narrows the review to the Pairs whose files changed since its recorded commit. `--full` reviews every Pair.

## 1. Pick the check

The Baseline SHA is the `<!-- baseline-sha: … -->` marker on the first line of the current `MIGRATION.md`. The changed files are those since the Baseline SHA, leaving out `MIGRATION.md` itself:

```bash
git diff --name-only <sha> -- e2e/mobile e2e/mobile-v2 libs/live-e2e-shared ':!e2e/mobile-v2/MIGRATION.md'
git ls-files --others --exclude-standard -- e2e/mobile e2e/mobile-v2 libs/live-e2e-shared ':!e2e/mobile-v2/MIGRATION.md'
```

Run a Full check when any of these holds, and say which one in the report:

- `--full` was asked for;
- there is no report, or it has no marker;
- the Baseline SHA is not in the current history: `git merge-base --is-ancestor <sha> HEAD` fails;
- the previous report's "Uncommitted changes" line is not `none`;
- this skill changed since then: `git diff --quiet <sha> -- .agents/skills/e2e-mobile-detox-wdio-review` fails;
- a changed file is not a spec, Runner, flow, page object, page registry or `userdata/` file: a helper, a setup file or anything in `libs/live-e2e-shared` can change any Pair.

Otherwise run a Narrowed check on the changed files.

## 2. Pair the specs

```bash
(cd e2e/mobile/specs && find . -name '*.spec.ts' | sed 's|^\./||' | sort)
(cd e2e/mobile-v2/specs && find . -name '*.spec.ts' | sed 's|^\./||' | sort)
```

- A Detox spec pairs with the WDIO spec at the same path, otherwise with the only WDIO spec of the same file name. Two candidates or more: report the WDIO spec as `out of sync`.
- A Detox spec with no WDIO spec is `pending`. There is nothing to review.
- A WDIO spec with no Detox spec is `out of sync`. Look it up in `git log --diff-filter=DR --name-status --format= -- e2e/mobile/specs` to say whether the Detox spec was deleted, renamed, or never existed.

## 3. Review each Pair, checks in order

In a Narrowed check, review only the Pairs whose spec, Runner, flows, page objects, page registry (`page/index.ts`, `pages/pages.ts`) or `userdata/` files appear in the changed files. Every other Pair keeps its status from the previous report.

Follow each spec into the code it runs: its Runner, then the flows, page object methods and setup it calls. Pairs that share a Runner usually share findings: review the Runner once, then check what each spec passes to it.

1. **Same scope.** The WDIO copy covers the same scenarios, steps and assertions as the Detox spec: same tests, same checks, same device and platform conditions, same TMS ids and tags, same lock declarations (`declareBroadcastAccounts`, `declareCliBroadcastAccounts`, `declareSharedResources`) and broadcast opt-out. A difference in the [closed list](#allowed-differences) below is not a finding; anything else is, including a weaker check, a dropped device gate and a skipped test.
2. **Detox changes carried across.** In a Narrowed check, read `git diff <sha> -- <the Detox files of the Pair>` and check the WDIO copy carries the same change.
3. **User data current.** Both suites start from `BASE_USERDATA` in their `utils/userdata.ts`, then merge over it the `userdata` file, `appState` and `settings` given to `app.init` or `InitializationManager.initialize`. Check that:
   - `BASE_USERDATA` is the same in `e2e/mobile/utils/userdata.ts` and `e2e/mobile-v2/utils/userdata.ts`. A difference is a finding on every Pair.
   - Each Pair passes the same `userdata`, `appState` and `settings`.
   - Each file a Pair names has the same content on both sides: `diff <(jq -S . e2e/mobile/userdata/<name>.json) <(jq -S . e2e/mobile-v2/userdata/<name>.json)`.

   When a spec picks its user data at runtime, say so in the Notes instead.
4. **Removed specs.** The WDIO copies whose Detox spec was deleted or renamed, found in step 2.

QAA-1888 adds checks 5 to 7 here: artifact parity, Detox leakage, isolation.

## 4. Decide the status

| Status | When |
| --- | --- |
| `pending` | The Detox spec has no WDIO copy yet. |
| `in sync` | Same scope, no Detox change left behind, same user data. |
| `out of sync` | The WDIO copy exists, with any finding. |

The status is one value for both platforms, the worst of the two. Write each finding as one short line naming the file and member, prefixed with `[iOS]` or `[Android]` when it applies to one platform only. Example: `flows/swap.flows.ts selectCurrency still skips when the ticker is already selected (Detox removed this in utils/swapUtils.ts)`. Findings go in your summary, not in the report.

## 5. Write the report

Rewrite `e2e/mobile-v2/MIGRATION.md` from [the template](report-template.md): one row per Detox spec, plus one per WDIO spec without a Detox original, sorted by area then spec.

## 6. Report back

Give the counts per status, the findings by area, the renames you would add to the [closed list](#allowed-differences), and the path of the report. Do not offer to fix the findings in the same run.

## Allowed differences

The closed list of ways a WDIO spec may differ from its Detox spec without changing its scope. Only a human adds to it.

| Detox | WDIO | Same scope when |
| --- | --- | --- |
| Imports through `@e2e/` and the Detox globals (`app`, `$TmsLink`, `Account`, …) | Explicit imports through `@e2e-mobile/` | Always: where a symbol comes from never changes scope. |
| `setTeamOwner`, `$TmsLink`, `$Tag`, `$Owner` | `addOwner`, `addTestId`, `addTag` from `@wdio/allure-reporter` | Same owner, TMS ids and tags. |
| The `@Step` decorator on a page object method | `step()` wrapping the method body | Same step title. |
| `beforeAll` / `afterAll` | `before` / `after` | Always: Mocha names for the same hooks. |
| `app.init(...)` in `beforeAll` | `InitializationManager.initialize(...)` at the start of `it(...)` | Same user data, Speculos app, CLI commands and feature flags. |
| `app.<page>.<method>()` | `pages.<page>.<method>()` | Same page and method. |
| One options object passed to the Runner | Positional arguments | The same values reach the Runner. |
| `setEnv("DISABLE_TRANSACTION_BROADCAST", true)` | `disableAppBroadcast()` | Always: WDIO does not read `setEnv`, and both keep the app from broadcasting. |
| A page object or flow method | The same method under another name | It uses the same locators and makes the same check, and is listed in the confirmed renames. |

Confirmed renames (Detox name → WDIO name): none yet.
