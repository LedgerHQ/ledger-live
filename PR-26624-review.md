# Self-review: PR #26624 — [LWDM] feat(coin-algorand): validate and craft opt-in intents

https://github.com/LedgerHQ/ledger-live/pull/26624 · head `452748e25e8` · draft · 2 commits · 11 files (+660 / −70) · reviewed 2026-12-16

## Checks run on the PR head

The PR head's `libs/coin-modules/coin-algorand` was downloaded through the GitHub API, with no git fetch or worktree. It was linked to the repo's existing `node_modules`; the dependency lists are identical.

| Check | Command (from `package.json`) | Result |
|---|---|---|
| Unit tests | `jest` | **451 / 451 pass**, 38 suites |
| Typecheck | `tsc --project tsconfig.build.json --noEmit` (the `build` script) | **clean** |
| Typecheck incl. tests | `tsc --project tsconfig.json --noEmit` | 1 error in `ledger-wallet-framework/src/bridge/jsHelpers.ts` (`bip32-path` types). The same error is on `develop`, so the PR didn't add it. |
| Lint | `oxlint src` | **clean** |
| Format | `oxfmt src --check` with the root `oxfmt.config.mts` | **clean** |
| Integration tests | `jest --config=jest.integ.config.js` | Not run locally (hits mainnet). **Passed in CI** ("Coin modules integration tests"). |
| CI | all checks | green or skipped |
| Changeset | `.changeset/chilled-birds-nail.md` | `@ledgerhq/coin-algorand: minor`. It is the only package in the diff, so the changeset is exact. |

## Verdict on the hint: "safe to merge to develop, must not change or break prod"

**#26624's own diff cannot change production today.** Merging it also **does not reach `develop`**.

### 1. The PR targets a stacked branch, not `develop`

```
develop  ←  #26565  remove the participation-rewards claim flow   (draft)
         ←  #26613  make algorandResources optional              (draft)
         ←  #26624  this PR                                      (draft)
```

- The base is `feat/coin-algorand-retire-algorand-resources`. The stack is 149 commits behind `develop`.
- #26565 and #26613 change shipped app code: the desktop and mobile rewards-claim screens, plus the legacy `getTransactionStatus`, `prepareTransaction`, serialization and `transaction-observability`. **They are not covered by this review.** They carry the real production risk of the stack.

### 2. Nothing in production reaches the changed code

| Changed code | Only production entry point | Gate |
|---|---|---|
| `logic/validateIntent.ts` | `createApi().validateIntent` | generic bridge |
| `logic/craftTransaction.ts` (`craftApiTransaction`, `craftOptInTransaction`) | `createApi().craftTransaction` | generic bridge |
| `api/index.ts` | live-common `families/algorand/coinModuleApi.ts` → `getCoinModuleApi("algorand", "local")` | generic bridge |
| `logic/common.ts`, `errors.ts` | the files above | — |

- `bridge/impl.ts` routes a family to the generic bridge only when `isGenericCoinFrameworkFamily(family)` is true. `genericCoinFrameworkFamilies.json` has no `algorand` entry, and `algorandRouting.test.ts` asserts that it stays off.
- The legacy bridge imports one file from `logic/`: `validateMemo`. This PR doesn't touch it.
- Other `getCoinModuleApi` users outside the router call methods this PR doesn't change: `buildIntent.ts` calls `craftTransactionData`, and `tronify.ts` calls `genericValidateAddress`.
- At the PR head, live-common doesn't even have `families/algorand/bridge/api.ts`. The stack forked before it existed.

### 3. Residual risk: npm consumers outside this repo

`@ledgerhq/coin-algorand` is public. Its `package.json` has no `"private"`. A minor bump reaches any external service calling `createApi()` once it upgrades. `coinModuleApi.ts` names "coin-service and A4" as readers. **I don't know** whether they call `validateIntent` or `craftTransaction`. What they would see change:

1. `validateIntent`: `errors.fees = FeeTooLow` when `customFees.value < 1000`, including `0`.
2. `validateIntent` and `craftTransaction` throw on any `type` other than `send` or `optIn`. Before, every type was validated and crafted as a send.
3. `craftTransaction` now signs with `options.customFees`. Before, it ignored options and always estimated.
4. A send-max that leaves 0 is an error. A native fee above 10% of the amount gets a `feeTooHigh` warning.
5. A token send with an empty asset id is an error (validate) or throws (craft). Before, it was crafted as a **native payment**. This was a real bug, and the PR fixes it.

Points 1–4 copy legacy-bridge rules, and sibling modules (bitcoin, cardano) already forward `options?.customFees` the same way. Ask the coin-service and A4 owners before release.

## Findings

### Medium — the opt-in crafter route is not guarded by any test

`craftTransaction.test.ts` "should craft an opt-in from an intent whose asset has the generic token type" uses `recipient === sender`. With that input, the send crafter and the opt-in crafter build byte-identical transactions.

Reproduced with a mutation: `case "optIn"` in `craftApiTransaction` was replaced with the send crafter call.

```
== craft optIn routed to send crafter: 0 failing
```

Failure scenario: a refactor merges the two branches. An opt-in intent with any other recipient then crafts a 0-amount asset transfer **to that address**, not an opt-in. CI stays green.
Fix: set `recipient: "OTHER_ADDR"` in that test and keep the `arcv === sender` assertion. One line.

### Low — validation and crafting disagree on the opt-in recipient

- `validateRecipient` (`validateIntent.ts`) checks only that the recipient is present and valid. For `optIn` it skips the self check, and nothing requires `recipient === sender`.
- `craftOptInTransaction` ignores `recipient` and sends to `sender`.
- The new test "still requires a recipient" enforces a field the crafter never reads.

An intent `{ type: "optIn", recipient: <other valid address> }` validates clean and signs a different transaction. The device shows the real one, so the impact is low. The legacy bridge avoids this: `prepareTransaction` forces `recipient = account.freshAddress`.
Fix: for `optIn`, error when `intent.recipient !== intent.sender`. Then drop or reword "still requires a recipient".

### Low — an unprepared fee reads "Fees are too low… Please increase them"

The generic `getTransactionStatus` always passes `customFees` with `transaction.fees ?? 0`. So before `prepareTransaction` runs, `validateIntent` returns `FeeTooLow`, which renders "Fees are too low to be accepted by the network. Please increase them". The legacy bridge returns `FeeNotLoaded` in that state. The test "errors on a zero fee, as for a transaction that was never prepared" locks this in. It's inactive today; decide before enabling the generic bridge.

### Low — the unknown-type throw in the crafter is untested, and an old message is stale

- No test hits the `default` branch of `craftApiTransaction`. The mutation that changes its throw survived (`0 failing`). The PR description claims "An unknown intent type throws in both validation and crafting", but only validation is tested.
- `craftApiTransaction` still throws `"Only send transaction intent is supported"` (`craftTransaction.ts:117`) for a non-transaction intent, though it now crafts opt-ins too. Reword to "Only transaction intents are supported".

### Nit — three ad hoc copies of `new Error("Asset Id is not set")`

Two new copies are in `validateIntent.ts` (opt-in and send), and the legacy `getTransactionStatus.ts` has the third. That's 3 copies, the extraction bar. A small `AlgorandAssetIdNotSet` class in `errors.ts` beside `FeeTooLow` would do. The legacy copy shows this pattern is accepted, so it's optional.

## Other platforms and chains

- **Other platform:** no app code in the diff. The only cross-platform consumer, live-common `coinModuleApi.ts`, is shared by desktop and mobile and gated the same way on both.
- **Other chains:** bitcoin and cardano forward `options?.customFees` from `api/index.ts` the same way. Tron uses the same `intent.type || "send"` fallback in `validateIntent`. Cardano also throws on an unsupported mode. The PR follows existing precedent and moves nothing into shared code.
- **Optional additions:** the new trailing `memo?` parameter of `craftOptInTransaction` has one caller, inside the module. `isAsaAsset`, `ALGORAND_MIN_FEE` and `FeeTooLow` are used only inside coin-algorand. `logic/index.ts` doesn't re-export them.
- **Shared code:** none. Every changed file is inside `coin-algorand`.

## Test review (revert checks)

I made 23 mutations, each a single line broken, and ran the affected test file. Sources were restored after each run (md5 verified).

| Diff line broken | Test that fails |
|---|---|
| `api/index.ts` forwards `options?.customFees` | "should forward the custom fees…" (+ the updated delegate test) |
| craft uses `customFees?.value` | "should sign with the custom fee" |
| craft falls back to `estimateFees` | "should estimate the fee without a custom fee" |
| craft `isAsaAsset` (accepts `type: "token"`) | "…generic token type" |
| craft `invariant(assetId, …)` | "should reject an opt-in without an asset id…" |
| craft token send without id throws | "should reject a token send without an asset id…" |
| `craftOptInTransaction` passes `memo` | "…generic token type" (note check) |
| **craft `case "optIn"` → opt-in crafter** | **none** (Medium above) |
| **craft `default` throw** | **none** (Low above) |
| validate: opt-in may send to self | "accepts a self-directed opt-in…", "accepts a balance covering…" |
| validate: opt-in requires a recipient | "still requires a recipient" |
| validate: opt-in asset id check | "errors when no asset is selected" |
| validate: opt-in +0.1 ALGO reserve | both reserve-error tests |
| validate: send asset id check | "token send without an asset id…" |
| validate: send-max of 0 is an error | "errors when the balance only covers the reserve and the fee" |
| validate: `feeTooHigh` added / native only | "warns on a native send…" / "does not warn on a token send" |
| validate: `FeeTooLow` / only when a fee is passed | 2 "fee too low" tests / "raises no fee error when no fee is passed" |
| validate: missing `type` means send | "validates an intent without a type as a send" + 15 older tests |
| validate: unknown type throws | "throws on an unsupported intent type" |

Notes:
- "token send fees: errors when the native balance cannot pay the fee" guards an **existing** line that had no test before. Removing that line fails only this test, so it's a real coverage gain, not a duplicate.
- "sends the one microalgo above the reserve and the fee" passes with the new send-max line removed. It guards the `<= 0n` boundary (it fails at `<= 1n`). Keep it.
- The craft tests pair `toHaveBeenCalledWith` with `toHaveBeenCalledTimes`, as the rule requires. No new suppressions, no `any`, no section-divider comments.

## Before this reaches `develop`

1. Fix the Medium test gap: one line in `craftTransaction.test.ts`.
2. Review #26565 and #26613. They hold the changes users would see.
3. Rebase the stack on `develop` (149 behind), rerun CI, and merge bottom-up: #26565 → #26613 → #26624.

## Skill feedback

- **Hints already covered:** "can't change prod" is partly covered by *Regression analysis → Shared code* (list other callers).
- **Hints not covered:**
  - *Determine review scope* has no PR-URL case. Proposed item 4: "A PR URL: review `gh pr diff`. If its base isn't the branch the user named, say so first and list the PR stack down to that branch."
  - *Regression analysis* never asks whether production can reach the code. Proposed bullet: "**Reachability.** For each changed export, trace it to its runtime entry point and the flag or registry that gates it. State whether shipped code can reach it today."
  - *Before reporting → changesets* doesn't cover external consumers. Proposed sentence: "If the package is public on npm, list the behaviour changes an external caller sees on upgrade."
- **Findings reached by instinct:**
  - The skill's `git fetch` step clashes with a no-git-write rule. Proposed fallback: "If git writes are not allowed, download the head package through `gh api` into the scratchpad and symlink its `node_modules`. Point `tsconfig` `extends` and the formatter config at the repo's files by absolute path, and drop repo-only jest reporters."
  - The Medium finding came from mutating a routing `switch` whose branches give identical output for the test's input. Proposed line for `test-review.md`: "For each new branch of a dispatch, check that the test input makes that branch's output differ from the other branches'."
