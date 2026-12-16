# Detox to WDIO migration glossary

The Ledger Wallet Mobile e2e tests are moving from the Detox suite (`e2e/mobile`) to the WDIO suite (`e2e/mobile-v2`). Both suites run side by side until the cutover, and a diff-review keeps track of how far each spec has come. WDIO words such as Spec and Runner are in the [WDIO glossary](../../../e2e/mobile-v2/GLOSSARY.md).

## Language

### Suites

**Detox**:
The mobile e2e framework being retired.

**Detox suite**:
The mobile e2e tests written for **Detox** in `e2e/mobile`, and the source of truth during the migration.
_Avoid_: v1, legacy suite, old suite

**WDIO suite**:
The mobile e2e tests in `e2e/mobile-v2`, each ported from the **Detox suite**.

### Tests

**Detox spec**:
A **Spec** of the **Detox suite**.

**WDIO spec**:
A **Spec** of the **WDIO suite**.

**Pair**:
A **Detox spec** and the **WDIO spec** copied from it.
_Avoid_: mapping, counterpart

**Orphan**:
A **WDIO spec** with no **Detox spec** to pair with, and no record of one being deleted.

**Scope**:
The scenarios, steps and assertions a **Spec** covers, including the device and platform conditions it runs under.
_Avoid_: coverage

**Allowed difference**:
A known way a **WDIO spec** differs from its **Detox spec** that does not change its **Scope**. Anything not listed as one counts as a change in **Scope**.
_Avoid_: cosmetic diff

### Diff-review

**Diff-review**:
The comparison of every **Pair** that produces the **Migration report**. It suggests work and changes nothing else.
_Avoid_: sync check, migration check

**Migration report**:
The record of every **Detox spec**'s **Status**, written only by the **Diff-review**.
_Avoid_: migration status, migration file

**Baseline SHA**:
The commit the previous **Migration report** was produced on.

**Full check**:
A **Diff-review** that compares the contents of every **Pair**, ignoring history.

**Narrowed check**:
A **Diff-review** that re-compares only the **Pairs** whose files changed since the **Baseline SHA**.

**Finding**:
One reason behind an **out of sync** **Status**, tagged with the platform it applies to when only one is affected. Reported by the **Diff-review**, not written in the **Migration report**.

### Statuses

**Status**:
The migration state of one **Detox spec**, one value for both platforms, the worst of the two.

**pending**:
The **Detox spec** has no **WDIO spec** yet.

**in sync**:
The **WDIO spec** has the same **Scope** and the same user data as its **Detox spec**.

**out of sync**:
The **Pair** differs in **Scope**, misses a **Detox** change or uses stale user data, the **Detox spec** was deleted or renamed, or the **WDIO spec** is an **Orphan**.
