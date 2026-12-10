---
name: e2e-mobile-detox-wdio-review
description: Compare every Detox mobile e2e spec with its WDIO copy in e2e/mobile-v2 and rewrite e2e/mobile-v2/MIGRATION.md, a report of each spec's migration status. Reports only, never fixes. Use when asked to review, refresh or check the Detox to WDIO migration, before migrating an area of specs to WDIO, or after migrating one.
---

# Detox to WDIO diff-review

Produce `e2e/mobile-v2/MIGRATION.md`: one row per Detox spec, with its status. The words used here (Pair, Baseline SHA, Full check, Finding, the statuses) are defined in [the migration glossary](GLOSSARY.md).

**Report only.** Never edit a spec, a page object, a flow, a `userdata/` file or `equivalences.json`. The only file this skill writes is `MIGRATION.md`, and only through `render.mjs`. Do not commit it: the person who ran the skill decides.

## Invocation

```text
/e2e-mobile-detox-wdio-review [--full]
```

Without `--full`, a previous report narrows the review to the Pairs whose files changed since its recorded commit. `--full` reviews every Pair. The script falls back to a Full check by itself when there is no report or its commit is not in the current history.

## 1. Collect the facts

```bash
mkdir -p "$TMPDIR/detox-wdio-review"
node e2e/tooling/detox-wdio-review/collect.mjs [--full] --out "$TMPDIR/detox-wdio-review/collected.json"
```

Read `meta` (mode, Baseline SHA, uncommitted paths) and the rows where `needsReview` is true. For each one, `review.detoxFiles` and `review.wdioFiles` list the files and members its spec really runs, `deterministic` lists findings you cannot clear, and `candidates` lists differences the script suspects.

## 2. Review each Pair, checks in order

Pairs that share a Runner usually share findings: review the Runner once, then check what each spec passes to it.

1. **Same scope.** The WDIO copy covers the same scenarios, steps and assertions as the Detox spec: same tests, same checks, same device and platform conditions, same TMS ids and tags. Read the listed members on both sides. A difference on the closed list in [`equivalences.json`](../../../e2e/tooling/detox-wdio-review/equivalences.json) is not a finding; anything else is, including a weaker check, a dropped device gate and a skipped test. A candidate you can trace to an allowed difference is cleared.
2. **Detox changes carried across.** When the Detox side changed since the Baseline SHA (`review.detoxChanged`), check the WDIO copy carries the same change.
3. **`userdata/` current.** Already settled by the script, as `deterministic` findings.
4. **Removed specs.** Already settled by the script, as `deterministic` findings on WDIO copies whose Detox spec was deleted or renamed.

QAA-1888 adds checks 5 to 7 here: artifact parity, Detox leakage, isolation.

## 3. Decide the status

| Status | When |
| --- | --- |
| `in sync` | Same scope, no unapplied Detox change, no finding. |
| `out of sync` | The WDIO copy exists, with any finding. The findings explain what differs. |

`pending` comes from the script: the Detox spec has no WDIO copy yet, so there is nothing to review. A row with `deterministic` findings stays `out of sync`.

The report shows only the status. Findings go in the verdicts and in your summary to the person who ran the skill. Write each finding as one short line naming the file and member, prefixed with `[iOS]` or `[Android]` when it applies to one platform only. Example: `flows/swap.flows.ts selectCurrency still skips when the ticker is already selected (Detox removed this in utils/swapUtils.ts)`.

If you believe a candidate is a renamed method with the same locators and the same check, keep it as a finding and list it in your summary: a human adds confirmed renames to `assertionRenames`.

## 4. Render the report

Write the verdicts, one per reviewed row, without repeating its `deterministic` findings:

```json
[{ "key": "swap/swapETH_SOL.spec.ts", "status": "out of sync", "findings": ["…"] }]
```

```bash
node e2e/tooling/detox-wdio-review/render.mjs \
  --collected "$TMPDIR/detox-wdio-review/collected.json" \
  --verdicts "$TMPDIR/detox-wdio-review/verdicts.json"
```

It refuses a missing verdict, an unknown status, or a status that clears a deterministic finding: fix the verdicts and run it again.

## 5. Report back

Give the counts per status, the most important findings by area, the renames you would add to `equivalences.json`, and the path of the report. Do not offer to fix the findings in the same run.

## Checking this skill

`pnpm --filter @ledgerhq/e2e-detox-wdio-review test` checks how the report is written and read back, and the verdict guards.
