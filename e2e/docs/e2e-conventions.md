# Shared E2E conventions

Rules for desktop and mobile E2E tests and the shared code they use in `libs/live-e2e-shared`. MUST and MUST NOT are required. SHOULD is the default, and the same section states any exception.

## Test state

### Setup MUST be deterministic

Tests MUST seed dismissed introductions, onboarding, and settings through fixtures and feature flags. Tests MUST NOT branch the flow on whether something is visible.

### Feature Flags

Set `E2E_FEATURE_FLAGS_JSON` to inject feature flags for a Desktop or Mobile run. The value MUST be a JSON object of flag keys. An empty value is ignored. Arrays, scalars, `null`, and invalid JSON MUST be rejected.

```json
{
  "myFeature": {
    "enabled": true,
    "params": {
      "foo": "bar"
    }
  }
}
```

```bash
export E2E_FEATURE_FLAGS_JSON='{"myFeature":{"enabled":true,"params":{"foo":"bar"}}}'
```

Feature Flags apply in this order. A later layer replaces the same key:

1. Built-in E2E defaults.
2. The preset from `E2E_DESKTOP_FEATURE_FLAGS` or `E2E_MOBILE_FEATURE_FLAGS` (if set).
3. `E2E_FEATURE_FLAGS_JSON`.
4. Per-test flag (set in the spec or at test initialization).

See [Desktop Feature Flag Presets](../desktop/README.md#feature-flag-presets) and [Mobile Feature Flag Presets](../mobile/README.md#feature-flag-presets) for available options.

## Shared support

### Shared fixtures and helpers MUST live in libs/live-e2e-shared

Shared data, types, and utility functions MUST be declared in `libs/live-e2e-shared` when both desktop and mobile use them. Client-specific logic MUST stay in the desktop or mobile directory.

## Page objects

### Selectors MUST live on the page object that renders the screen

Specs MUST NOT repeat selector or test-id string literals.

### Selectors MUST be non-public and readonly

Selectors MUST be `private readonly`. A selector that is part of a subclass contract MUST be `protected readonly`. A selector MUST NOT be public.

### A value used in a locator MUST be the product's id for that entity

When a locator builds a testID from test data, the value MUST be the id the product renders for that entity, for every value callers pass. When a fixture field holds another entity's id, such as a token whose `id` is its chain's, the locator MUST use or add a separate field. The existing field MUST NOT change, since other code (`coinTeamOwner`) relies on it.

```ts
// BAD: XLM_USDC.id is "stellar", the XLM row's id
byId(`transfer-asset-picker-${currency.id}`);

// GOOD: assetId, a field to add, holds the token row's id
byId(`transfer-asset-picker-${currency.assetId}`);
```

### Page objects MUST own atomic UI actions

A spec MUST describe only the scenario.

### A page object MUST keep one assertion-method prefix

The prefix MUST be one of `expect*`, `check*`, or `verify*`, and that page object MUST keep it.

### Cross-page workflows MUST live in a util, builder, or flow

Reusable scenario orchestration across independent pages MUST live in a util, builder, or flow module. A cohesive action MAY remain on the page object that owns its input and delegate to a composed destination page.

## Tests

### Every test MUST include a TMS annotation

Every test MUST include a TMS annotation with a valid `B2CQA-XXXX` id. See [Desktop](../desktop/docs/e2e-desktop-conventions.md#every-test-must-include-a-tms-annotation) and [Mobile](../mobile/docs/e2e-mobile-conventions.md#the-test-function-must-call-tmslink) for how each client attaches it.

### Tests MUST declare their place in the Allure tree

Desktop and mobile reports share one tree: Team › Folder › test, and Team › Send folder › Scenario › test for New Send Flow sends. Teams on this tree: Coin-integration and BST. Other teams keep a team-only owner until they move, and then join this list.

- Every test MUST declare its team. A test whose team is on the tree MUST also declare its folder, and its scenario for a New Send Flow send.
- A test's team MUST be looked up before asking the user, who is asked only when nothing below gives one [`Team`](../../libs/live-e2e-shared/src/enum/Team.ts) value:
  1. A test of what a coin module provides (its accounts, receive, send, staking) about one currency MUST use `coinTeamOwner(currency.id)` ([`coinTeamOwner.ts`](../../libs/live-e2e-shared/src/data/coinTeamOwner.ts)), which follows CODEOWNERS: BST 1, 2 and 3 coins go to BST, the rest to Coin-integration.
  2. Any other test, one spanning several currencies included, takes the owner its spec file, or other specs of the same feature, already declare.
  3. Otherwise, it takes the CODEOWNERS team of the product code it drives, when that maps to one `Team` value.
- The folder MUST be a `TestFolder` value from [`TestFolder.ts`](../../libs/live-e2e-shared/src/enum/TestFolder.ts), not a string. Adding a token account is `SUBACCOUNTS`, not `ACCOUNTS`.
- A New Send Flow send MUST take its folder from `sendFolder(accountToDebit)` and MUST add a `SendScenario`. A send through the legacy flow MUST use `LEGACY_TESTS`. Other folders, `LEGACY_TESTS` included, MUST NOT take a scenario.
- A new folder or scenario MUST be added to those enums, so both apps show it under the same name.
- A title MUST read `` `[${currency.testLabel}] - Action - qualifier` ``, or `Action - qualifier` for a test not about one currency, and MUST be unique within its folder or scenario, since the tree shows nothing else there.

See [Desktop](../desktop/docs/e2e-desktop-conventions.md#every-describe-must-declare-its-team) and [Mobile](../mobile/docs/e2e-mobile-conventions.md#the-test-function-must-call-tmslink) for how each client declares them.

### Tests MUST NOT be tagged `@smoke` unless the user explicitly asks

Agents MUST NOT add the `@smoke` tag to a new or existing test, and MUST NOT move a test into the smoke suite, unless the user explicitly asks for it in the current request. A test without the tag stays without it.

### Tests MUST NOT hide an interaction failure

Tests MUST NOT add retry loops, manual polling, or a second tap to hide an interaction failure. An incorrect wait MUST be fixed. Otherwise the underlying product, environment, build, or test-flow issue MUST be diagnosed.

### Tests MUST declare what they broadcast from or what state they change

A test MUST declare the QAA account it broadcasts from, with the app or with a CLI command such as a token approval. It MUST also declare shared state it changes, such as the Pay card. No test on another worker or CI machine then uses them at the same time.

It MUST declare the debited account, e.g. `accountToDebit` or `delegation.account`, not the credited one. A token account locks its parent, since both spend from the same address. A test that always disables app broadcast declares no app account.

See [Desktop](../desktop/docs/e2e-desktop-conventions.md#tests-that-broadcast-or-change-shared-state-must-lock-with-exclusivelockfor) and [Mobile](../mobile/docs/e2e-mobile-conventions.md#tests-that-broadcast-or-change-shared-state-must-declare-it-before-their-describe) for how each client declares them, and [Exclusive lock](exclusive-lock.md) for how the lock works and how to read its logs.

### Ambiguous parameters MUST use one options object

A function or constructor MUST take a single options object instead of positional parameters when it has any of:

- 3 or more parameters
- an optional parameter that callers would skip with `undefined`
- 2 or more parameters of the same type that could be swapped without a type error (for example `tmsLinks` and `tags`)

Keep 1–2 obvious parameters positional.

Declare an `XxxOptions` type, take `options: XxxOptions` and destructure it on the first line. In a constructor, declare the fields and assign each one explicitly rather than `Object.assign(this, options)`, so strict checks still cover every field. Callers pass only the fields they need. Keep `""` where it is a real value: it is not the same as omitting the field.

## Reviews

### A review MUST challenge every added `@smoke` tag

When a diff adds `@smoke` to a test, whether through `extraTags` or any other tag list, the review MUST ALWAYS leave a comment on that line, even when the PR description says the tag was requested. The comment MUST start with ⚠️ and MUST:

- ask whether the tag is really needed and whether it was discussed with QA
- explain that a `@smoke` test runs on every PR, so adding the tag adds that test to the CI time and flakiness risk of every PR

### A review MUST check the test's product claims against product code

A test encodes claims about the product: the field a testID is built from, the screens a branch expects, the ids an enum or fixture passes. A review MUST check each claim the diff adds against the source that decides it: the product code that renders it (search `apps/` and `features/` for the testID or its constant), the fixture or enum definition, and the call sites. The test's own comments are not evidence. The review MUST check every value reachable callers pass, not only the one in the diff. A mismatch MUST cite the changed test line, the decisive product, fixture or caller line, and the reachable input or path that shows it. When no such path can be shown, the review MUST raise it as a question that names the source to check, not drop it.
