# e2e/tooling/detox-wdio-review

Node CLIs behind the [`e2e-mobile-detox-wdio-review`](../../../.agents/skills/e2e-mobile-detox-wdio-review/SKILL.md) skill. They compare each Detox mobile spec with its WDIO copy and write [`e2e/mobile-v2/MIGRATION.md`](../../mobile-v2/MIGRATION.md). Words such as Pair, Baseline SHA and the statuses are defined in the skill's [glossary](../../../.agents/skills/e2e-mobile-detox-wdio-review/GLOSSARY.md).

| File | Role |
| --- | --- |
| `collect.mjs` | Pairs the specs, follows each one into its runner, flows and page objects, and prints the facts as JSON: assertion calls, device and platform conditions, test titles, TMS ids, tags, user data, and what changed since the Baseline SHA. It sets a provisional status and marks the Pairs the agent must review. |
| `render.mjs` | Merges the agent's verdicts into the collected facts and writes the report. It refuses a missing verdict, an unknown status, or a status that clears a finding the script established. |
| `report.mjs` | Writes and reads back the report, including the Baseline SHA it records. |
| `equivalences.json` | The closed list of allowed differences, and the method renames a human confirmed. |

The skill never edits a spec, a page object or a `userdata/` file: `MIGRATION.md` is the only file it writes.

```bash
pnpm --filter @ledgerhq/e2e-detox-wdio-review test
```
