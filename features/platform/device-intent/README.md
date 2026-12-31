# @features/platform-device-intent

> [!CAUTION]
> **Status: UNSTABLE** — The Device Intent Executor (DIE) pattern is actively rolling out across wallet flows; API may change.

Shared types, helpers and the **Device Intent Executor** component for Ledger Wallet.

See the [ADR: Device Intent Executor component](https://ledgerhq.atlassian.net/wiki/spaces/WXP/pages/6852083917) for the full design rationale.

## Summary

### Who should read this

- **Wallet flow developers** integrating device interactions (sign, fetch address, broadcast, etc.) in LWM or LWD.
- **Engineers migrating** an existing flow from the legacy `connectApp` / `DeviceAction` patterns to DIE.
- **Coin module maintainers** wiring up new intents for additional coins or flows.
- **Maintainers of the executor itself** looking for the internal lifecycle, state machine, and orchestration contracts.

### What's covered

- **Concepts** — what a Device Intent is, what the Device Intent Executor (DIE) is, and how they fit together.
- **Design rules** — the principles that keep the Device Intent Executor simple and the device UX consistent, and the rules for changing it.
- **Usage guide** — implementation checklist, mounting the executor, building the `deviceInitializationInput`, defining and structuring intents, orchestrating multi-step (and context-switching) flows.
- **Runtime contracts and observability** — completion, intent/context co-changes, cancellation, callbacks, interactive jobs, idle state.
- **Pitfalls and common mistakes** when integrating.
- **Internals** — three-layer architecture, XState lifecycle, hook orchestration, disconnection handling.
- **Installation**.

## Table of contents

- [Compatibility](#compatibility)
  - [LWM (Ledger Wallet Mobile)](#lwm-ledger-wallet-mobile)
  - [LWD (Ledger Wallet Desktop)](#lwd-ledger-wallet-desktop)
  - [CLI](#cli)
- [Device model identifiers](#device-model-identifiers)
- [What is a Device Intent?](#what-is-a-device-intent)
  - [Anatomy of an Intent](#anatomy-of-an-intent)
- [What is the Device Intent Executor?](#what-is-the-device-intent-executor)
  - [High-level flow](#high-level-flow)
- [Design rules](#design-rules)
  - [Principles](#principles)
  - [Rules for changes](#rules-for-changes)
- [Exports](#exports)
  - [Core types](#core-types-srccorets)
  - [Executor types](#executor-types-srcexecutorts)
- [Usage Guide](#usage-guide)
  - [Intent implementation checklist](#intent-implementation-checklist)
  - [Mounting the executor](#mounting-the-executor)
  - [Custom headers from intent components](#custom-headers-from-intent-components)
  - [Preventing the user from closing the drawer (LWM)](#preventing-the-user-from-closing-the-drawer-lwm)
  - [Preventing the user from closing the dialog (LWD)](#preventing-the-user-from-closing-the-dialog-lwd)
  - [Building the `deviceInitializationInput`](#building-the-deviceinitializationinput)
  - [Defining intents](#defining-intents)
  - [Structuring intents (single vs. multiple)](#structuring-intents-single-vs-multiple)
  - [Orchestrating a multi-intent flow](#orchestrating-a-multi-intent-flow)
  - [Job completion contract](#job-completion-contract)
  - [Changing `deviceInitializationInput` and `intent` together](#changing-deviceinitializationinput-and-intent-together)
  - [Observability: callbacks](#observability-callbacks)
  - [Cancelling an intent](#cancelling-an-intent)
  - [Enabling / disabling](#enabling--disabling)
  - [Idle state and `lastIntentSnapshot`](#idle-state-and-lastintentsnapshot)
  - [Interactive jobs with callbacks in `JobState`](#interactive-jobs-with-callbacks-in-jobstate)
  - [Working with ledgerjs `Transport`-based code](#working-with-ledgerjs-transport-based-code)
  - [Pitfalls and common mistakes](#pitfalls-and-common-mistakes)
- [How It Works](#how-it-works)
  - [Three-layer architecture](#three-layer-architecture)
  - [State machine lifecycle](#state-machine-lifecycle)
  - [XState v5 and auto-cancellation](#xstate-v5-and-auto-cancellation)
  - [Hook orchestration of simultaneous prop changes](#hook-orchestration-of-simultaneous-prop-changes)
  - [Callback refs for freshness](#callback-refs-for-freshness)
  - [Device disconnection monitoring](#device-disconnection-monitoring)
- [Installation](#installation)

## Compatibility

### LWM (Ledger Wallet Mobile)

Fully supported via the app's `DeviceIntentExecutor` wrapper at
`apps/ledger-live-mobile/src/mvvm/components/DeviceIntentExecutor/`. Mount it
as shown in [Mounting the executor](#mounting-the-executor) — the connection,
context-initialisation, and intent-error screens are all wired with
platform-specific components.

### LWD (Ledger Wallet Desktop)

Supported via the app's `DeviceIntentExecutor` wrapper at
`apps/ledger-live-desktop/src/mvvm/components/DeviceIntentExecutor/`. It mirrors
the LWM integration and injects desktop-specific platform components for the
connection, context-initialisation, and error screens. The shared core
(`DeviceIntentExecutor`, state machine, intent definitions, initialization logic
via `ensureAppReadyUseCase`) remains platform-agnostic.

### CLI

Not supported out of the box. DIE is designed for React apps and assumes a
React component renderer for each phase. That said, several pieces are
individually reusable from a CLI host:

- **[`ensureAppReadyUseCase`][ensure-app-ready-uc]** can drive Phase 2 (open
  app, derivation, dependencies, deprecation handling, …) directly from a CLI
  with no React involved.
- **The DIE state machine** ([`DeviceIntentExecutorStateMachine.ts`][die-sm])
  is built on XState and could be wrapped by a non-React host that subscribes
  to its emitted states and drives it through events.
- **Intents** can be defined with placeholder components (`() => null`) if a
  CLI still wants to go through the executor — though the React layer adds
  little value in that context.

In practice the biggest win on the CLI is the **`Job` abstraction itself**:
keeping a flow's business logic inside a reusable `Job` (or composition of
reusable jobs) means the same logic can drive the LWM and LWD UI through DIE
_and_ power CLI commands directly, without duplicating device-interaction
code per platform.

[die-sm]: ./src/DeviceIntentExecutorStateMachine.ts

## Device model identifiers

The platform contract uses DMK `DeviceModelId` values exclusively:

- `DeviceConnectionParams.acceptedDeviceModelIds` accepts DMK IDs.
- `DeviceConnectionResult.connectedDevice.modelId` is the connected model ID.
- `compatDeviceModelId` does not exist.

A flow that cannot run on some models (a coin app missing on Nano S, for
example) excludes them with `acceptedDeviceModelIdsExcluding`. The executor
then refuses those models at device selection instead of failing later on the
device:

```ts
const deviceConnectionParams: DeviceConnectionParams = {
  acceptedDeviceModelIds: acceptedDeviceModelIdsExcluding([DeviceModelId.NANO_S]),
};
```

With no exclusion it returns `[]` (every model accepted). Excluding every model
throws `NoAcceptedDeviceModelError`.

Callers must adapt only at legacy boundaries. For example, Desktop and Mobile
convert accepted DMK IDs before calling the current legacy connection APIs:

```ts
const acceptedDeviceModelIds = deviceConnectionParams.acceptedDeviceModelIds.map(
  deviceModelId => dmkToLedgerDeviceIdMap[deviceModelId],
);
```

Likewise, code using a legacy bridge, persistence, analytics, or
`@ledgerhq/devices.getDeviceModel` derives its Ledger Wallet ID from the
connected device:

```ts
const legacyModelId =
  dmkToLedgerDeviceIdMap[deviceConnectionResult.connectedDevice.modelId];
```

## What is a Device Intent?

Many Ledger Wallet flows require one or more interactions with a connected
device: signing a transaction, approving a token, broadcasting, fetching data,
etc. A **device intent** is a typed, observable step that runs on (or alongside)
a connected Ledger device.

Each intent is defined in three layers:

1. **`IntentDefinition`** -- reusable, cross-platform logic: a label, execution
   flags and a `Job` function that receives the device connection / context and
   returns an `Observable` of typed state updates.
2. **`IntentPlatformDefinition`** -- extends the definition with a React
   component that renders the job's state on a specific platform (LWM or LWD).
3. **`Intent`** -- a runtime instance created from a platform definition and
   concrete input via `createIntent()`. This is what is actually passed to the
   executor.

### Anatomy of an Intent

At runtime, an Intent is essentially two things glued together: a **Job** that
runs against the connected device and a **Component** that renders the job's
state to the user.

```mermaid
---
title: Anatomy of a Device Intent
---
flowchart LR
    subgraph Intent["Device Intent"]
        direction LR
        Job["<b>Job</b><br/>job(dmk, sessionId)<br/>→ Observable&lt;JobState&gt;"]
        Comp["<b>Component</b><br/>(jobState) → React UI"]
        Job -.->|JobState stream| Comp
    end

    style Intent fill:#37474f,color:#fff
    style Job fill:#1976d2,color:#fff
    style Comp fill:#2e7d32,color:#fff
```

- **Job** — given the DMK and an active session, returns an
  `Observable<JobState>` describing the progress and outcome of the device
  interaction.
- **Component** — a React component that subscribes (via the executor) to the
  emitted `JobState` and renders it on the current platform.

## What is the Device Intent Executor?

The **Device Intent Executor** is a shared React component that centralises
device handling within Ledger Wallet flows. It is mounted by a caller screen
and is responsible for:

- **Device selection & connection** -- selecting a device and establishing a DMK
  session (via a platform-injected `DeviceConnectionComponent`).
- **Device context initialisation** -- installing / opening an app, performing
  derivation, etc. (via a platform-injected
  `DeviceContextInitializerComponent`).
- **Intent execution** -- subscribing to the current intent's `Job` observable
  and rendering its state through the intent's `component`.
- **Device runtime concerns** -- handling disconnects, lock state, retries and
  context switches so that individual jobs don't have to.

The caller retains ownership of the business flow: it decides which intent is
current, when the device initialization input changes, and when the flow is done. The
executor standardises the difficult runtime concerns that are common to every
device-centric flow.

### High-level flow

```mermaid
sequenceDiagram
    actor Caller as Caller screen<br/>(e.g. Swap)
    participant DIE as Device Intent Executor<br/>(react component)
    participant UI as Device Intent Executor UI
    participant Dev as Device

    Caller->>DIE: mount with<br/>deviceInitializationInput + intent

    rect rgba(33, 150, 243, 0.2)
        Note over DIE,Dev: Phase 1 — Device selection & connection
        DIE->>UI: show Connection screen
        UI->>Dev: connect (DMK)
        Dev-->>UI: connected
        UI-->>DIE: device connected (DMK session)
    end

    rect rgba(76, 175, 80, 0.2)
        Note over DIE,Dev: Phase 2 — Device context initialisation
        DIE->>UI: show Initializer screen<br/>(using deviceInitializationInput)
        UI->>Dev: open app / derivation / dependencies
        Dev-->>UI: ready
        UI-->>DIE: device context ready
    end

    rect rgba(255, 152, 0, 0.2)
        Note over DIE,Dev: Phase 3 — Intent execution
        DIE->>DIE: intent.job(dmk, sessionId)
        DIE->>DIE: subscribe to returned Observable
        loop while job is running
            DIE->>Dev: APDU exchanges
            Dev-->>DIE: APDU responses
            DIE->>UI: show Intent screen with JobState
            DIE-->>Caller: onIntentJobStateChanged
        end
        DIE-->>Caller: onIntentJobComplete
    end

    Note over Caller,Dev: After intent completion,<br/>the caller has two options:

    alt Pass a new intent only
        Caller->>DIE: new intent
        Note over DIE,Dev: Re-run Phase 3 only<br/>(Phase 1 + Phase 2 preserved)
    else Pass a new intent AND deviceInitializationInput
        Caller->>DIE: new intent + deviceInitializationInput
        Note over DIE,Dev: Re-run Phase 2 → Phase 3<br/>(Phase 1 connection preserved)
    end
```

## Design rules

The Device Intent Executor is the main way to run a device flow in Ledger
Wallet, such as signing flows. Device management flows, such as My Ledger and
onboarding, have their own. These rules keep the Device Intent Executor simple
and keep the device UX the same in every flow that uses it. They apply to the
callers, to the app wrappers and to the package itself.

### Principles

1. **Change the Device Intent Executor only for a product need that flows
   share.** Each option added to it is one more way to use it. A change needs a
   need that several flows share, agreed with the device team
   (`@ledgerhq/live-devices`). A single flow or a devtool adapts to the
   Device Intent Executor, not the other way round.
2. **Let the Device Intent Executor handle device states and errors.** It shows
   each device state and error (device locked, unsupported firmware, no storage
   left, disconnection…) with the right screen and actions, and the user closes
   it (`onUserCancel`). Do not close or unmount the executor because of a device
   state, and do not rebuild error handling on top of it: each copy drifts from
   the others and from the device UX. If the Device Intent Executor handles a
   case badly, improve it (principle 1).
3. **Follow the existing architecture.** Add to the Device Intent Executor the
   way its existing parts were added. The rules below apply this to the common
   cases.

### Rules for changes

- **Configuration carries dependencies, not events.** `initializerConfig`
  injects the initializer's dependencies, for example in tests. Lifecycle
  events are callbacks: on `DeviceIntentExecutorProps` (like
  `onIntentJobError`) and on the platform component props (like
  `onContextInitialized`). Add a missing callback next to them, and list it in
  [Observability: callbacks](#observability-callbacks).
- **The contract lives in the package, and both wrappers stay in sync.** Change
  the contract in `@features/platform-device-intent`. A change to the LWM or
  LWD wrapper (`apps/*/src/mvvm/components/DeviceIntentExecutor/`) comes with
  the same change in the other wrapper, in the same PR.
- **A new callback identity never restarts device work.** Keep callbacks in
  refs (see [Callback refs for freshness](#callback-refs-for-freshness)), not
  in the dependencies of an effect that runs device work. Otherwise a
  re-render can open the app on the device again.
- **Device states are classified in one place.** The rules that classify
  `EnsureAppReady` states (retryable, blocking, failure) live in
  `@ledgerhq/live-dmk-shared`, as exhaustive `switch` statements. The apps use
  them and do not write their own.
- **No flow-specific logic.** The package and the app wrappers never branch on
  which flow is running. `sourceFlow` is an opaque analytics label: forward it,
  never compare it. Logic for one flow belongs in the caller or in the consumer
  of the event.

## Exports

### Core types (`src/core.ts`)

| Export                                                          | Description                                                                  |
| --------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| `DeviceConnectionParams`                                        | Declarative params for device selection                                      |
| `DeviceConnectionResult`                                        | Result of a device connection (DMK session + connected device)               |
| `DeviceExtractedContext`                                        | Normalised info produced once the initializer has established device context |
| `Job<JobState, Input, Result>`                                  | Execution logic emitting UI state and reporting a typed final result         |
| `IntentDefinition<JobState, Input, Result>`                     | Reusable, cross-platform definition of one step                              |
| `IntentPlatformDefinition<JobState, Input, ExtraProps, Result>` | Platform-specific definition adding a UI component                           |
| `IntentListeners<JobState, Result>`                             | Optional lifecycle and result callbacks attachable to an intent instance     |
| `Intent<JobState, Input, ExtraProps, Result>`                   | Runtime instance passed to the executor                                      |
| `createIntent(definition, input, listeners?)`                   | Helper to instantiate an `Intent` from a platform definition                 |

### Device model helpers (`src/acceptedDeviceModelIds.ts`, `src/errors.ts`)

| Export                                              | Description                                                               |
| --------------------------------------------------- | ------------------------------------------------------------------------- |
| `acceptedDeviceModelIdsExcluding(unsupportedIds?)`  | Builds `acceptedDeviceModelIds` accepting every model but the given ones  |
| `NoAcceptedDeviceModelError`                        | Thrown by `acceptedDeviceModelIdsExcluding` when every model is excluded  |

### Executor types (`src/executor.ts`)

| Export                                                              | Description                                                                                               |
| ------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| `DeviceConnectionComponent`                                         | React component type for the device connection UI                                                         |
| `DeviceContextInitializerComponent`                                 | React component type for the device context initialisation UI                                             |
| `ErrorComponent`                                                    | React component type for error screens (connection and intent)                                            |
| `InvalidOperationComponent`                                         | React component type for the terminal invalid-operation screen                                            |
| `ExecutorPlatformConfiguration`                                     | Groups all platform-injected UI components (connection, initialisation, intent errors, invalid-operation) |
| `ExecutorState`                                                     | Discriminated union of executor lifecycle states                                                          |
| `DeviceIntentExecutorProps<JobState, Input, ExtraProps, InitInput>` | Props for the `DeviceIntentExecutor` component                                                            |

### Component (`src/DeviceIntentExecutor.tsx`)

| Export                 | Description                                                                                                                                                                                                                      |
| ---------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `DeviceIntentExecutor` | Cross-platform React component that maps executor lifecycle phases to the platform-injected UI. Wrapped by each app's own `DeviceIntentExecutor` (`LLM/components/DeviceIntentExecutor`, `LLD/components/DeviceIntentExecutor`). |

## Usage Guide

### Intent implementation checklist

Once you are familiar with the concepts below, use this checklist as a compact
implementation guide for adding a new intent.

1. **Choose the intent granularity for the flow.**
   If every device interaction happens in the same device app, prefer one
   intent and keep orchestration inside its job. If the flow crosses device
   apps or app requirements, use one intent per device context, each with its
   own `deviceInitializationInput`, and orchestrate the phases from a shared
   hook.
   Read more:
   [Structuring intents](#structuring-intents-single-vs-multiple),
   [When to split into multiple intents](#when-to-split-into-multiple-intents),
   [Orchestrating a multi-intent flow](#orchestrating-a-multi-intent-flow).

2. **Decide where the intent lives.**
   Keep the whole intent, renderers included, in one directory of the
   `features/` package that owns it. Move the renderers into the apps only when
   they need `@ledgerhq/live-common` or components that still live in the apps.
   Either way, orchestration hooks take the platform definitions they run as
   injected params, so their tests can inject mock intents.
   Read more:
   [Recommended file organization](#recommended-file-organization),
   [Splitting the intent from its renderers](#splitting-the-intent-from-its-renderers),
   [`IntentDefinition`](#1-intentdefinition----shared-cross-platform-logic),
   [`IntentPlatformDefinition`](#2-intentplatformdefinition----platform-specific-ui).

3. **Define the intent input.**
   Include the raw business input the job needs, such as a swap quote,
   transaction payload, or user address. Also include injected dependencies
   that are not available when the intent definition is declared but are needed
   at execution time, such as feature flags, analytics helpers, or flow-specific
   logic. This keeps the intent reusable while preserving dependency inversion.
   Read more:
   [Defining intents](#defining-intents),
   [Runtime `Intent` via `createIntent()`](#3-runtime-intent-via-createintent).

4. **Define the `JobState` union.**
   Model every state the UI needs to display as a discriminated union so the
   platform component can render with an exhaustive switch. If a state needs
   user interaction, such as displaying a warning before resuming execution,
   carry callbacks in `JobState` and let the React component call them from UI
   handlers.
   Read more:
   [`IntentDefinition`](#1-intentdefinition----shared-cross-platform-logic),
   [`IntentPlatformDefinition`](#2-intentplatformdefinition----platform-specific-ui),
   [interactive jobs with callbacks in `JobState`](#interactive-jobs-with-callbacks-in-jobstate).

5. **Implement the job.**
   Choose the implementation style that best fits the flow: an RxJS pipeline,
   an imperative `new Observable(observer => { ... })`, or another internal
   abstraction. Consider XState when orchestration is complex, especially when
   it includes user interactivity, retries, guards, or many explicit
   transitions. The job should emit `JobState` values for the intent UI, report
   the consumer-facing `Result` through `onResult`, model recoverable errors as
   `JobState`, and complete when the intent is finished.
   Read more:
   [`IntentDefinition`](#1-intentdefinition----shared-cross-platform-logic),
   [Job completion contract](#job-completion-contract),
   [Working with ledgerjs `Transport`-based code](#working-with-ledgerjs-transport-based-code),
   [Pitfalls and common mistakes](#pitfalls-and-common-mistakes).

6. **Implement the platform components.**
   Add the intent component for each supported platform, such as LWM and LWD.
   Render from `JobState` with an exhaustive switch, and use an `assertNever`
   helper so newly added `JobState` variants cannot be missed silently.
   Read more:
   [`IntentPlatformDefinition`](#2-intentplatformdefinition----platform-specific-ui),
   [Recommended file organization](#recommended-file-organization).

7. **Integrate the executor in the flow.**
   Import the platform-specific DeviceIntentExecutor component, build the
   `deviceInitializationInput` with the appropriate helper, then either use the
   flow orchestration hook or create the intent at runtime and pass it with the
   initialization input to the DIE component. Attach `onResult` on
   `createIntent()` to capture consumer-facing results, and wire cancellation or
   lifecycle callbacks when the flow needs them. `JobState` is for the intent
   UI only.
   Read more:
   [Mounting the executor](#mounting-the-executor),
   [Building the `deviceInitializationInput`](#building-the-deviceinitializationinput),
   [Observability: callbacks](#observability-callbacks),
   [Cancelling an intent](#cancelling-an-intent),
   [Changing `deviceInitializationInput` and `intent` together](#changing-deviceinitializationinput-and-intent-together).

### Mounting the executor

The executor is typically placed inside a bottom sheet (LWM) or modal (LWD).
Each app provides a thin wrapper, also named `DeviceIntentExecutor`, that injects
the platform-specific UI components (device connection, context initialiser,
error screens). The caller screen mounts that wrapper and passes all the
required props:

Do not import the raw `DeviceIntentExecutor` from `@features/platform-device-intent/react`;
always import the app's wrapper from `LLM/components/DeviceIntentExecutor` or
`LLD/components/DeviceIntentExecutor`.

Both platform wrappers require a `sourceFlow` value for analytics. It is
passed as a property on all DIE tracking events so they can be attributed to
the originating user flow.

```tsx
import { createIntent } from "@features/platform-device-intent";
import { DeviceIntentExecutor } from "LLM/components/DeviceIntentExecutor";

function MyFlowScreen({ enabled, onDone }: Props) {
  const [intent, setIntent] = useState(() =>
    createIntent(myIntentPlatformDefinition, {
      /* input */
    }),
  );

  return (
    <DeviceIntentExecutor
      enabled={enabled}
      sourceFlow="send" // several possible values (e.g "receive", "wallet_api" etc.)
      deviceConnectionParams={{ acceptedDeviceModelIds: [] }}
      deviceInitializationInput={{
        appName: "Ethereum",
        dependencies: [],
        requireLatestFirmware: false,
      }}
      intent={intent}
      intentComponentExtraProps={{ title: "Sign transaction" }}
      onExecutorStateChanged={state => {
        /* track lifecycle */
      }}
      onIntentJobStateChanged={jobState => {
        /* optional UI / debug reaction — not for flow results */
      }}
      onIntentJobComplete={() => {
        /* advance flow */
      }}
      onIntentJobError={error => {
        /* handle error */
      }}
    />
  );
}
```

`onExecutorStateChanged` and `cancelIntentRequestId` are optional.

The LWM and LWD wrappers call `onUserCancel` with the `DeviceFlowFailure` of the
error screen the user closed, or `null`. A job error goes to `onIntentJobError`.

### Custom headers from intent components

The LWM and LWD `DeviceIntentExecutor` wrappers own their platform
chrome and render a default header. When a specific intent needs a more
explicit title, description, or header density, its platform component can
replace that default header by rendering
`OverrideDeviceIntentExecutorHeader`.

The intent component should place the override where the header should appear,
usually at the top of its render tree. Consumers do not call the internal context
hook directly; the override component registers itself with the platform wrapper,
hides the default header while it is mounted, and renders its children as the
active header:

```tsx
import { BottomSheetHeader } from "@ledgerhq/lumen-ui-rnative";
import { OverrideDeviceIntentExecutorHeader } from "@ledgerhq/live-dmk-shared/react";

function MyIntentComponent({ jobState }: Props) {
  return (
    <>
      <OverrideDeviceIntentExecutorHeader>
        <BottomSheetHeader title="Review transaction" density="compact" />
      </OverrideDeviceIntentExecutorHeader>
      {/* intent content */}
    </>
  );
}
```

Use the platform's normal header component and props for the desired UX (for
example, `BottomSheetHeader` in LWM). The component is a no-op outside a Device
Intent Executor wrapper, so intent components stay reusable in tests and
non-executor previews.

### Preventing the user from closing the drawer (LWM)

The LWM `DeviceIntentExecutor` bottom sheet is **dismissable by default**: the
user can close it by pressing the backdrop, dragging it down, or tapping the
close button in the header.

That is the wrong behavior while the device is waiting for the user to act on it
(unlock the device, allow a secure connection, confirm opening an app, sign /
review a transaction on the device, etc.) or while an operation is in progress
on the device (installing an app, transferring data). Closing the drawer in
those moments breaks the in-flight device flow, so the drawer must be
**non-dismissable** for as long as that pending action lasts.

To do that, render `ModalLock` (`~/components/ModalLock`) only while the step
is on screen. While mounted, it disables the backdrop press and the
pan-down-to-close gesture, and hides the close button; it automatically restores
normal behavior as soon as it unmounts (and on navigation blur), so you never
reset anything by hand.

**When an intent component should use it:** whenever its current `jobState`
represents a request that is pending on the device and the user must complete it
there. Mount `ModalLock` for exactly those states, and leave it unmounted for
idle, terminal, or error states where the user should be free to back out.

```tsx
import ModalLock from "~/components/ModalLock";

function MySignIntentComponent({ jobState }: Props) {
  const awaitingUserOnDevice = jobState.type === "awaiting-signature";

  return (
    <>
      {awaitingUserOnDevice && <ModalLock />}
      {/* intent content */}
    </>
  );
}
```

The device-context initialization phase already does this for the states where a
device action is pending or an operation is ongoing (`UnlockDevice`,
`AllowSecureConnection`, `ConfirmOpenApp`, `InstallingApp` and `Loading`), so you
only need to handle the pending states specific to your own intent.

### Preventing the user from closing the dialog (LWD)

The LWD `DeviceIntentExecutor` dialog is dismissable by default. During a pending
device action or operation, mount `DeviceBlocker` from
`~/renderer/components/DeviceAction/DeviceBlocker` in the active desktop
initializer or intent component:

```tsx
import { DeviceBlocker } from "~/renderer/components/DeviceAction/DeviceBlocker";

function MySignIntentComponent({ jobState }: Props) {
  const awaitingUserOnDevice = jobState?.type === "awaiting-signature";

  return (
    <>
      {awaitingUserOnDevice && <DeviceBlocker />}
      {/* intent content */}
    </>
  );
}
```

While it is mounted, the executor prevents dismissal through the close button,
Escape, backdrop click, and Lumen's `onOpenChange(false)` callback. It restores
normal dismissal as soon as it unmounts. The parent still owns explicit flow
closure through `enabled={false}`, and intent components can still use their
injected `onClose` callback for an explicit close CTA.

The device-context initialization phase already mounts `DeviceBlocker` for the
same pending states as LWM (`UnlockDevice`, `AllowSecureConnection`,
`ConfirmOpenApp`, `InstallingApp` and `Loading`). For intent-specific pending
states, mount it in the platform renderer only for as long as the device action
is pending.

### Building the `deviceInitializationInput`

In the LWM and LWD wrappers, `deviceInitializationInput` is the input consumed
by [`ensureAppReadyUseCase`][ensure-app-ready-uc]: that's what the
platform-injected `DeviceContextInitializerComponent` calls during **Phase 2**
(opening / installing the requested app, performing derivation, validating the
expected account, surfacing deprecation, etc.).

You almost never want to build the `deviceInitializationInput` by hand. Most
Ledger Wallet flows already construct an **`AppRequest`** — the same domain
object historically passed to the legacy `connectApp` device-action (`account`,
`currency`, `tokenCurrency`, `appName`, `dependencies`, `requireLatestFirmware`,
`allowPartialDependencies`, `allowNonOnboardedDevice`, `requireSecureConnection`). Each platform LWM/LWD wrapper re-exports a scoped
helper that does the canonical translation from that shape into the structured
input the executor expects — for LWM that's
[`buildDeviceInitializationInput`][build-input-lwm]. It derives `appName`,
`dependencies`, `requiresDerivation`, `expectedAccount` and `deprecation` from
the `AppRequest`, so callers don't recompute any of them.

Under the hood, `buildDeviceInitializationInput` simply forwards to
[`buildEnsureAppReadyInput`][build-input], the shared cross-platform helper —
LWM consumers should prefer the scoped name.

[ensure-app-ready-uc]: ../../../libs/ledger-live-common/src/device/use-cases/ensureAppReady/ensureAppReadyUseCase.ts
[build-input]: ../../../libs/ledger-live-common/src/device/use-cases/ensureAppReady/buildEnsureAppReadyInput.ts
[build-input-lwm]: ../../../apps/ledger-live-mobile/src/mvvm/components/DeviceIntentExecutor/ContextInitializer/utils/buildDeviceInitializationInput.ts

#### Example: Sign Transaction flow

A "send / sign transaction" screen already has everything it needs to build an
`AppRequest`. Migrating it to DIE only adds a single call to
`buildDeviceInitializationInput` and feeds its result as
`deviceInitializationInput`:

```tsx
import { useEffect, useMemo, useState } from "react";
import { createIntent } from "@features/platform-device-intent";
import {
  buildDeviceInitializationInput,
  type InitializationInput,
} from "LLM/components/DeviceIntentExecutor";
import type { AppRequest } from "@ledgerhq/live-common/hw/actions/app";
import { FlowName } from "@ledgerhq/live-common/device-action/utils";

function SignTransactionStep({
  enabled,
  account,
  parentAccount,
  transaction,
  dependencies,
  requireLatestFirmware,
  onSigned,
  onError,
  onClose,
}: Props) {
  // 1) Build the AppRequest from the flow's domain inputs (same shape the flow
  //    already builds today for the legacy connectApp action).
  const appRequest = useMemo<AppRequest>(
    () => ({
      account,
      tokenCurrency: account.type === "TokenAccount" ? account.token : undefined,
      dependencies,
      requireLatestFirmware,
    }),
    [account, dependencies, requireLatestFirmware],
  );

  // 2) Translate the AppRequest into the executor's deviceInitializationInput.
  const [deviceInitializationInput, setDeviceInitializationInput] =
    useState<InitializationInput | null>(null);

  useEffect(() => {
    let cancelled = false;
    buildDeviceInitializationInput({ appRequest, flow: FlowName.send }).then(input => {
      if (!cancelled) setDeviceInitializationInput(input);
    });
    return () => {
      cancelled = true;
    };
  }, [appRequest]);

  // 3) Build the intent and mount the executor once the input is ready.
  const [intent] = useState(() =>
    createIntent(signTransactionIntentPlatformDefinition, {
      account,
      parentAccount,
      transaction,
    }),
  );

  if (!deviceInitializationInput) return null;

  return (
    <DeviceIntentExecutor
      enabled={enabled}
      deviceConnectionParams={{ acceptedDeviceModelIds: [] }}
      deviceInitializationInput={deviceInitializationInput}
      intent={intent}
      intentComponentExtraProps={{}}
      onIntentJobStateChanged={state => {
        /* optional UI / debug reaction — not for flow results */
      }}
      onIntentJobComplete={() => onSigned()}
      onIntentJobError={onError}
      onUserCancel={onClose}
    />
  );
}
```

Things to keep in mind:

- `buildDeviceInitializationInput` is **async** — it resolves currency /
  account / token requirements internally. Resolve it before mounting the
  executor with `enabled={true}`, since the executor needs a valid
  `deviceInitializationInput` to start Phase 2.
- The same `AppRequest` shape works for any flow that already has one (sign
  message, swap, exchange, account discovery, manage app install, …). Just
  pass the relevant `flow` name so deprecation screens are wired correctly.
- If your flow does not have an `AppRequest`, you can build an
  `InitializationInput` literal directly (see the [Mounting the
  executor](#mounting-the-executor) example), but
  `buildDeviceInitializationInput` remains the recommended path whenever an
  `AppRequest` is available.

### Defining intents

Intents are defined in three layers, from most reusable to most specific:

#### 1. `IntentDefinition` -- shared, cross-platform logic

An `IntentDefinition` contains the `Job` function and execution metadata. The
job receives the device connection, extracted context, typed input and an
`onResult` callback, and returns an `Observable<JobState>`.

The executor does not prescribe how a job is implemented internally. A job can
be written as an RxJS operator pipeline, as an imperative
`new Observable(observer => { ... })`, or by adapting another workflow tool.
Choose the style that makes the flow easiest to understand, test and maintain.
The boundary contract is what matters: emit meaningful `JobState` values for
the intent UI, report the final consumer-facing `Result` through `onResult`,
complete when the job is done, and keep internal orchestration details out of
React. `Result` is unconstrained, so an intent may use a plain success value or
its own discriminated union for success, failure and partial-result semantics.
Jobs conventionally call `onResult` once with their final result, but the
executor forwards every call so intent implementations remain free to report
more than one result when needed.

For complex flows with many explicit states, transitions, guards, retries or
user-driven branches, consider using a state machine such as XState internally.
It can be more verbose than a hand-written observable, but the explicit state
chart is often easier to read and maintain. The machine should remain an
implementation detail of the job; expose only `JobState` values through the
returned observable.

**Important: model errors as `JobState` values, not observable errors.** A job
observable should **not** error (i.e. should not call `observer.error()`).
Instead, include an error variant in your `JobState` discriminated union (e.g.
`{ step: "error"; error: Error }`) and emit it as a regular `next` value.
This gives you full control over the error UI through the intent's `component`,
whereas an observable error triggers a generic `executingIntentError` phase
handled by the platform-injected `IntentErrorComponent`, which cannot be
customised per intent. Convert thrown errors into emitted error states in
whichever style the job uses (for example, `catchError` in an RxJS pipeline or
`try` / `catch` in an imperative observable).

**Be aware of `jobState: undefined` before the first emission.** When the
executor starts running a job, the `jobState` passed to the intent's UI
component is `undefined` until the observable emits its first value. If the
observable begins with asynchronous work (e.g. a device call or network
request), the component will render with `jobState: undefined` for a while.

You can handle this in two ways:

- **Emit an initial state synchronously** from the job implementation (for
  example, `startWith(initialState)` in an RxJS pipeline or
  `observer.next(initialState)` in an imperative observable) so the component
  immediately receives a meaningful state.
- **Handle `undefined` in the component** by rendering a generic loading
  indicator when `jobState` is `undefined`.

Example of a synchronous initial emission in an RxJS pipeline:

```typescript
import { of } from "rxjs";
import { map, catchError, startWith, tap } from "rxjs/operators";
import type { Job } from "@features/platform-device-intent";

type MyJobState =
  | { step: "waiting-for-confirmation" }
  | { step: "signed"; signedTxHex: string }
  | { step: "error"; error: Error };

type MyJobResult = string;

const myJob: Job<MyJobState, { rawTxHex: string }, MyJobResult> = ({
  deviceConnectionResult,
  input,
  onResult,
}) =>
  signOnDevice(deviceConnectionResult.sessionId, input.rawTxHex).pipe(
    // Async device work follows
    tap(hex => onResult(hex)),
    map((hex): MyJobState => ({ step: "signed", signedTxHex: hex })),
    catchError(err =>
      of<MyJobState>({
        step: "error",
        error: err instanceof Error ? err : new Error(String(err)),
      }),
    ),
    // Synchronous initial emission -- the UI immediately knows what to render
    startWith<MyJobState>({ step: "waiting-for-confirmation" }),
  );

const MyIntentDefinition: IntentDefinition<MyJobState, { rawTxHex: string }, MyJobResult> = {
  label: "sign-transaction",
  requiresConnectedDevice: true,
  delegateDeviceLockStateHandlingToExecutor: true,
  job: myJob,
};
```

#### 2. `IntentPlatformDefinition` -- platform-specific UI

Extends the shared definition with a React component that renders the
`JobState` on a specific platform:

```tsx
const MobileSignTransactionView: React.FC<{
  jobState: MyJobState | undefined;
  extraProps: { title: string };
}> = ({ jobState, extraProps }) => {
  if (!jobState) return <Loading />;
  switch (jobState.step) {
    case "waiting-for-confirmation":
      return <DeviceConfirmation title={extraProps.title} />;
    case "signed":
      return <SuccessAnimation />;
    case "error":
      return <ErrorDisplay error={jobState.error} />;
  }
};

const MobileSignTransactionPlatformDef: IntentPlatformDefinition<
  MyJobState,
  { rawTxHex: string },
  { title: string },
  MyJobResult
> = {
  ...MyIntentDefinition,
  component: MobileSignTransactionView,
};
```

> Note: the `component` receives `jobState: JobState | undefined`. It is
> `undefined` before the first observable emission, so the component must
> handle that case (see the pitfalls section below).

#### 3. Runtime `Intent` via `createIntent()`

Before passing an intent to the executor, wrap the platform definition with
concrete input using `createIntent()`. Each call generates a new object with a
unique `uuid` (used for logging/debugging):

```typescript
const intent = createIntent(MobileSignTransactionPlatformDef, {
  rawTxHex: "0xabc...",
});
```

You can also attach optional lifecycle listeners directly on the intent (see
[Observability: callbacks](#observability-callbacks) for details):

```typescript
const intent = createIntent(
  MobileSignTransactionPlatformDef,
  {
    rawTxHex: "0xabc...",
  },
  {
    onResult: signedTxHex => {
      /* store the typed result */
    },
    onJobComplete: () => {
      /* intent-specific reaction */
    },
  },
);
```

**You must call `createIntent()` to produce a new object when you want the
executor to start a new intent.** The executor detects intent changes by
**reference equality**. Reusing the same object reference means the executor
sees no change and will not re-execute.

#### Recommended file organization

Keep the whole intent in one directory of the `features/` package that owns it:
contract, job, platform definition and both renderers. Platform extension
resolution picks the right component per app:

```text
features/<layer>/<package>/src/intents/myIntent/
├── types.ts
├── job.ts
├── intentDefinition.ts
├── component.web.tsx
└── component.native.tsx
```

`intentDefinition.ts` imports `./component` with no suffix. Rspack resolves
`.web` for LWD, Metro resolves `.native` for LWM, and Jest mirrors both. So a
single `IntentPlatformDefinition` covers both platforms: no base-versus-platform
definition split, and no `.native` twin of the barrel exporting it.

Recommended responsibilities:

- `types.ts` -- exports the intent's `JobState`, `Input`, `Result`, and
  `ExtraProps` types, plus the precomposed aliases for `MyIntentDefinition`,
  `MyIntentPlatformDefinition`, and runtime `MyIntent`.
- `job.ts` -- exports the `Job` implementation and any non-React helpers or
  constants used by that job.
- `intentDefinition.ts` -- exports the `IntentPlatformDefinition` (`label`,
  execution flags, `job`, `component`).
- `component.web.tsx` / `component.native.tsx` -- export the LWD and LWM React
  renderers receiving `jobState` and `extraProps`.

The suffix-less import makes knip report both `component.web.tsx` and
`component.native.tsx` as unused, so the package needs one knip pass per
platform: add a `knip.web.config.mjs` and a `knip.native.config.mjs` as the
[knip-migration](../../../.agents/skills/knip-migration/SKILL.md) skill
describes.

An orchestration hook takes the `IntentPlatformDefinition`s it runs as injected
params instead of importing the production intents. Its tests can then inject
small mock intents with deterministic jobs and trivial components, and assert
only the phase transitions, callback ordering, and prop wiring they care about.

#### Splitting the intent from its renderers

Move the renderers into the apps when they need something only the apps have:

- **`@ledgerhq/live-common`** or another legacy library a `features/` package
  must not import;
- **components that still live in the app** and are too costly to migrate.

A job that needs legacy code takes it through its `Input`, built by the app, so
the job stays in the package either way. The contract and job then live in a
`features/platform/intent-<name>` package, and each app binds them to its own
renderer.
[`@features/platform-intent-verify-address`](../intent-verify-address/README.md)
uses this layout: its job gets `startAddressVerification` from the app, and
PayTab binds it to a renderer in each app.

```text
features/platform/intent-my-intent/src/
├── types.ts
├── job.ts
└── intentDefinition.ts

apps/ledger-live-mobile/src/.../myIntent/
├── componentLWM.tsx
└── intentLWMDefinition.ts

apps/ledger-live-desktop/src/.../myIntent/
├── componentLWD.tsx
└── intentLWDDefinition.ts
```

`types.ts` and `job.ts` hold the same as above. The other files:

- `intentDefinition.ts` -- exports the shared `IntentDefinition` object
  (`label`, execution flags, `job`) with no platform UI dependency.
- `componentLWM.tsx` / `componentLWD.tsx` -- export the platform-specific React
  renderer receiving `jobState` and `extraProps`.
- `intentLWMDefinition.ts` / `intentLWDDefinition.ts` -- export the
  `IntentPlatformDefinition` built by combining the shared definition with the
  platform component.

`ExtraProps` nuance: even though `ExtraProps` live on
`IntentPlatformDefinition` rather than `IntentDefinition`, they should still be
declared in the shared `types.ts` when an orchestrator needs a stable typed
contract to inject platform-specific data into the renderer. In practice,
`Input` is the job input, while `ExtraProps` is the orchestrator-to-platform
injection surface.

If an intent is not shared yet, it is fine to keep the same five-file structure
inside a single app first, then move `types.ts`, `job.ts`, and
`intentDefinition.ts` into an intent package later without changing the
platform file naming.

### Structuring intents (single vs. multiple)

> Preliminary guidance — based on early integrations. Expect it to evolve as
> more real flows land.

For a given user flow, you have two ways to slice work between the caller and
the executor:

1. **One big intent** whose `Job` observable internally orchestrates several
   steps. That orchestration can be an RxJS pipeline, an imperative observable,
   a state machine, or another internal abstraction.
2. **Multiple intents** that the caller chains by swapping `intent` (and
   possibly `deviceInitializationInput`) on the executor (see
   [Orchestrating a multi-intent flow](#orchestrating-a-multi-intent-flow)).

#### Default: prefer a single intent

If the whole flow runs against the same device context (same app, same
account/derivation, same expected dependencies), build **one** intent and let
its job orchestrate sub-steps internally.

Reasons to prefer this:

- **Orchestration stays inside the job, not in React.** Sub-step wiring can be
  expressed with RxJS operators, an imperative observable, XState, or another
  internal abstraction. The important part is that React receives a clear
  stream of `JobState` values instead of coordinating sub-steps from
  `onIntentJobComplete`.
- **Sub-steps remain modular.** A single big job is just a composition of
  smaller building blocks -- functions, observables, state-machine actions or
  services -- that stay reusable across intents and apps.
- **No need to thread step results through React.** Intermediate results
  (e.g. a `signedTxHex`) stay inside the job implementation instead of having
  to be lifted to React state to feed the next intent's input.

The `JobState` example in [Defining intents](#defining-intents) — a job that
emits `waiting-for-confirmation` → `signed` → `error` — is already this
pattern: one intent, several internal steps in the discriminated union.

#### When to split into multiple intents

Split only when two consecutive steps need a **different device context**.
In practice that means:

- A different app (e.g. Exchange app for the swap quote acceptance, then the
  coin-specific app for the actual transaction sign).
- Different installation requirements (different dependencies, different
  `requireLatestFirmware`, etc.).

In those cases you must swap both `intent` and `deviceInitializationInput`
together to re-run Phase 2 (see [Changing
`deviceInitializationInput` and `intent` together](#changing-deviceinitializationinput-and-intent-together)),
which is exactly the contract the multi-intent orchestration pattern is
designed for.

If the steps share a context, keep them inside one job.

### Orchestrating a multi-intent flow

> This pattern is for **context-switching** flows. If every step runs against
> the same device context, prefer a single intent — see [Structuring intents](#structuring-intents-single-vs-multiple).

The caller owns the business flow. The recommended pattern is an
**orchestration hook** that:

1. Maintains flow state (current phase, terminal outcomes).
2. Captures each intent's typed `Result` with intent-level `onResult`, then
   advances on `onIntentJobComplete` (and handles `onIntentJobError`).
3. Returns the current `intent`, `deviceInitializationInput`,
   `intentComponentExtraProps`, and the callback props for the executor.

The canonical case is **Swap**: step 1 runs in the Exchange app to accept the
quote on the device, step 2 runs in the coin-specific app (e.g. Ethereum) to
sign the prepared transaction. Each step needs a different app, so
`deviceInitializationInput` changes alongside `intent` between steps.

```tsx
type FlowPhase =
  | {
      step: "exchange-init";
      intent: Intent<ExchangeInitJobState, ExchangeInitInput, ExtraProps>;
    }
  | { step: "signing"; intent: Intent<SignJobState, SignInput, ExtraProps> };

type FlowState =
  | { type: "running"; phase: FlowPhase }
  | { type: "done"; signedTxHash: string }
  | { type: "error"; error: Error };

const EXCHANGE_INITIALIZATION_INPUT: InitializationInput = {
  appName: "Exchange",
  dependencies: [],
  requireLatestFirmware: false,
};

function useSwapFlowOrchestration({ enabled, quote, platformDefs, deps }) {
  const lastResultRef = useRef<unknown>(undefined);

  const [state, setState] = useState<FlowState>(() => ({
    type: "running",
    phase: {
      step: "exchange-init",
      intent: createIntent(
        platformDefs.exchangeInit,
        { quote },
        {
          onResult: preparedTxHex => {
            lastResultRef.current = preparedTxHex;
          },
        },
      ),
    },
  }));

  // Each step needs a different app, so deviceInitializationInput is derived
  // from the current phase and changes alongside intent.
  const deviceInitializationInput = useMemo<InitializationInput>(() => {
    if (state.type !== "running") return EXCHANGE_INITIALIZATION_INPUT;
    switch (state.phase.step) {
      case "exchange-init":
        return EXCHANGE_INITIALIZATION_INPUT;
      case "signing":
        return deps.buildSigningInitializationInput(quote); // app: e.g. "Ethereum"
    }
  }, [state, quote, deps]);

  // Advance only once the job has completed.
  const onIntentJobComplete = useCallback(() => {
    if (state.type !== "running") return;
    switch (state.phase.step) {
      case "exchange-init": {
        const preparedTxHex = lastResultRef.current as string | undefined;
        if (!preparedTxHex) return;
        // Phase 2 will re-run in the coin app because both intent and
        // deviceInitializationInput change in the same render.
        setState({
          type: "running",
          phase: {
            step: "signing",
            intent: createIntent(
              platformDefs.sign,
              { preparedTxHex },
              {
                onResult: signedTxHash => {
                  lastResultRef.current = signedTxHash;
                },
              },
            ),
          },
        });
        break;
      }
      case "signing": {
        const signedTxHash = lastResultRef.current as string | undefined;
        if (!signedTxHash) return;
        setState({ type: "done", signedTxHash });
        break;
      }
    }
  }, [state, platformDefs, deps]);

  // ... return executor props derived from state, with deviceInitializationInput
}
```

The screen renders the executor when the flow is running, and terminal
success/error UI otherwise:

```tsx
function SwapFlowScreen({ enabled, quote, onClose }) {
  const { state, executorProps } = useSwapFlowOrchestration({ enabled, quote, ... });

  if (state.type === "done") return <SuccessScreen txHash={state.signedTxHash} />;
  if (state.type === "error") return <ErrorScreen error={state.error} />;

  return <DeviceIntentExecutor {...executorProps} />;
}
```

### Job completion contract

The executor's state machine enforces a strict rule: **no job may be running
when the caller changes `intent` or `deviceInitializationInput`**. The job
observable must have completed (or errored) first. If either prop changes
while a job is still active, the state machine enters the terminal
`invalidOperation` state -- an unrecoverable dead end that signals a bug in
the caller.

In practice this means:

- **`onIntentJobComplete` is the definitive signal** that a job has finished
  and it is safe to transition to the next phase. Always drive phase
  transitions from this callback.
- **Use intent-level `onResult` to capture the typed consumer-facing
  result.** It is independent from `JobState`. Jobs normally report their final
  result once, but every reported result is forwarded. Store it (typically in a
  ref) and wait for `onIntentJobComplete` before changing the intent or
  context.
- **`JobState` is for the intent UI only.** Do not derive the next intent's
  input, a flow outcome, or any other consumer-facing value from
  `onIntentJobStateChanged` / `onJobStateChanged`.
  The job is still running when they fire.
- **Interactive jobs must complete before the orchestrator advances.** If a
  job waits for user action, emit callbacks in `JobState` and let the intent
  component call them from UI handlers. The callback can resume the job, emit a
  terminal state such as `cancelled`, then complete the observable. This keeps
  interactivity inside the job/component contract. See
  [Interactive jobs with callbacks in `JobState`](#interactive-jobs-with-callbacks-in-jobstate).

### Changing `deviceInitializationInput` and `intent` together

When a flow step requires both a different app context (e.g. switching from
Ethereum to Bitcoin) and a different intent, **both props must change in the
same React render** -- i.e. from a single state update.

The executor internally guarantees that when both change simultaneously,
`reinitialize` is dispatched to the state machine before `setIntent`.
From idle this produces: idle -> `deviceInitialization` (via reinitialization),
then the intent change is absorbed as a self-transition that updates the stored
intent without changing state. This is safe.

If they change in **separate renders**, the executor may enter an inconsistent
state. For example, changing the intent alone from idle triggers
`intentExecution` with the old (stale) context; then reinitializing with the
new input during intent execution causes an `invalidOperation`.

```typescript
// CORRECT -- single state update, both values change in one render
setState({
  type: "running",
  phase: {
    step: "next-phase",
    intent: createIntent(nextPlatformDef, nextInput),
    deviceInitializationInput: {
      appName: "Bitcoin",
      dependencies: [],
      requireLatestFirmware: false,
    },
  },
});

// WRONG -- async work between updates causes two separate renders
setIntent(createIntent(nextPlatformDef, nextInput));
const data = await fetchSomething(); // <-- forces a new render boundary
setDeviceInitializationInput({
  appName: "Bitcoin",
  dependencies: [],
  requireLatestFirmware: false,
});
```

> Note: in React 18+, two synchronous `setState` calls in the same event
> handler are batched into a single render, so that specific case is safe.
> The danger arises when an `await`, `setTimeout`, or other async boundary
> separates them -- each call then triggers its own render with only one
> prop changed.

### Observability: callbacks

There are two levels of callbacks for job lifecycle events:

#### Executor-level callbacks (on `DeviceIntentExecutorProps`)

The executor reports progress and lifecycle changes through callback props:

| Callback                            | Fires when                                                                                                                                                          |
| ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `onExecutorStateChanged(state)`     | Optional. The executor transitions between lifecycle phases (`connectingDevice`, `initializingDeviceContext`, `executingIntent`, `idle`, and their error variants). |
| `onIntentJobStateChanged(jobState)` | Optional. The running job's observable emits a new `JobState` value (UI / observability only).                                                                      |
| `onIntentJobComplete()`             | Optional. The job observable completes (no more emissions). The executor transitions to `idle`.                                                                     |
| `onIntentJobError(error)`           | Optional. The job observable errors. The executor transitions to `executingIntentError`.                                                                            |

All callbacks use refs internally, so the executor always calls the **latest**
version of each callback without needing to be recreated when the callback
identity changes.

#### Platform component callbacks

The executor passes these callbacks to the components each app injects:

| Callback                         | Component   | Fires when                                                                                                                                 |
| -------------------------------- | ----------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| `onConnected(connectionResult)`  | Connector   | The device is connected. The executor starts initializing the device.                                                                      |
| `onContextInitialized(context)`  | Initializer | The app is ready on the device. The executor runs the intent.                                                                              |
| `onDeviceDisconnected(error)`    | Initializer | The initialization failed because the device disconnected, or sent an empty USB reply while its session stays open. The executor shows its Disconnected screen, and Retry goes back to connecting the device. |

#### Intent-level callbacks (on `Intent`)

Each intent instance can optionally carry its own lifecycle callbacks:

| Callback                      | Fires when                                       |
| ----------------------------- | ------------------------------------------------ |
| `onJobStateChanged(jobState)` | The job observable emits a new `JobState` value (UI / observability only). |
| `onResult(result)`             | The job reports a typed `Result` value.          |
| `onJobComplete()`             | The job observable completes.                    |
| `onJobError(error)`           | The job observable errors.                       |

These are set via the optional `listeners` argument to `createIntent()`:

```typescript
const intent = createIntent(
  myDef,
  { derivationPath: "44'/60'/0'/0/0" },
  {
    onResult: result => {
      /* capture the consumer-facing result */
    },
    onJobStateChanged: state => {
      /* optional UI / debug reaction — not for flow results */
    },
    onJobComplete: () => {
      /* advance to next phase */
    },
  },
);
```

**Firing order:** intent-level callbacks fire **before** executor-level
callbacks. This lets an intent-specific `onResult` handler (e.g. storing a
derived address) run before a cross-cutting executor callback reads it.

Intent-level callbacks are useful for orchestrating multi-intent flows where
each phase needs its own reaction logic, while executor-level callbacks handle
cross-cutting concerns (updating global state, logging, debug UI).

### Cancelling an intent

To cancel the currently running job, set `cancelIntentRequestId` to a new
value (typically a UUID). The executor stops the job observable, transitions to
idle, and the `lastIntentSnapshot` preserves the job state at the time of
cancellation. A caller that never cancels the job leaves the prop out.

```typescript
const [cancelId, setCancelId] = useState<string | undefined>(undefined);

const cancelCurrentIntent = useCallback(() => {
  setCancelId(crypto.randomUUID());
}, []);

// Pass cancelId as cancelIntentRequestId to the executor
```

Setting the **same** value again is a no-op. Each cancellation request
requires a **new** value.

### Enabling / disabling

The `enabled` prop controls the executor's lifecycle:

- **`false`** -- the executor is hidden and inactive. Any running job is
  terminated and the internal state machine is destroyed. The hook returns
  `null`.
- **`true`** -- the executor starts fresh from the device connection phase.

Toggling is safe and idempotent. A common pattern is tying `enabled` to the
visibility of the bottom sheet / modal.

### Idle state and `lastIntentSnapshot`

When a job completes or is cancelled the executor transitions to **idle**.
During idle, the executor renders the **last intent's component** with the
**last emitted `jobState`** and the current `intentComponentExtraProps`. This
is stored in a `lastIntentSnapshot`.

This behaviour allows the UI to display a "success" or "completion" screen
from the previous intent while the caller decides the next step (e.g. setting
a new intent, closing the flow, or showing terminal UI).

If no intent has ever executed, `lastIntentSnapshot` is `null` and the
executor renders nothing during idle.

### Interactive jobs with callbacks in `JobState`

`JobState` does not have to be serializable -- it can contain functions.
Because `JobState` is just a TypeScript type flowing from the observable to the
component via React state, it can carry callbacks. This enables interactive
patterns where the job pauses and emits callbacks for the UI to resume or
cancel it. This is a natural fit for React: those callbacks end up as props
passed to the intent component.

For example, a job can display transaction warnings before broadcasting. The
user can ignore the warning, which resumes execution, or cancel, which emits a
final `cancelled` state and completes the job:

```typescript
import { Observable } from "rxjs";
import type { Job } from "@features/platform-device-intent";

type TransactionWarning = { message: string };

type MyJobState =
  | {
      type: "transactionChecksWarning";
      warnings: TransactionWarning[];
      onIgnoreWarning: () => void;
      onCancel: () => void;
    }
  | { type: "broadcasting" }
  | { type: "done"; txHash: string }
  | { type: "cancelled" };

const myJob: Job<MyJobState, { signedTxHex: string }> = ({ input }) =>
  new Observable<MyJobState>(async subscriber => {
    let resolveWarning!: (action: "ignore" | "cancel") => void;
    const warningAction = new Promise<"ignore" | "cancel">(resolve => {
      resolveWarning = resolve;
    });

    subscriber.next({
      type: "transactionChecksWarning",
      warnings: await getTransactionWarnings(input.signedTxHex),
      onIgnoreWarning: () => resolveWarning("ignore"),
      onCancel: () => resolveWarning("cancel"),
    });

    const action = await warningAction;
    if (action === "cancel") {
      subscriber.next({ type: "cancelled" });
      subscriber.complete();
      return;
    }

    subscriber.next({ type: "broadcasting" });

    const txHash = await broadcast(input.signedTxHex);
    subscriber.next({ type: "done", txHash });
    subscriber.complete();
  });
```

The intent component renders warning actions that call
`jobState.onIgnoreWarning()` or `jobState.onCancel()`, creating a two-way
communication channel between the job and the UI without external state.

### Working with ledgerjs `Transport`-based code

DIE gives jobs **native access to the DMK**: the `Job` function receives the
live `DeviceManagementKit` instance and the current `sessionId` directly via
`deviceConnectionResult`. Whenever possible, prefer calling DMK use cases and
device actions directly — that's the long-term target shape of every flow.

However, plenty of ledgerjs code (e.g. coin-specific signers like
`@ledgerhq/hw-app-eth`) still expects a `@ledgerhq/hw-transport` `Transport`
instance. For those cases DIE provides a thin adapter so a job can keep using
them on top of the active DMK session.

#### `DmkCompatTransport`

Wrap the active DMK session in a `DmkCompatTransport` and pass it to whatever
expects a `Transport`:

```ts
import { DmkCompatTransport } from "@ledgerhq/live-dmk-shared";
import Eth from "@ledgerhq/hw-app-eth";
import { defer, map, catchError, of } from "rxjs";
import type { Job } from "@features/platform-device-intent";

const myJob: Job<MyJobState, { txHex: string }> = ({ deviceConnectionResult, input }) =>
  defer(async () => {
    const transport = new DmkCompatTransport(
      deviceConnectionResult.dmk,
      deviceConnectionResult.sessionId,
    );
    const eth = new Eth(transport);
    return await eth.signTransaction("44'/60'/0'/0/0", input.txHex);
  }).pipe(
    map((signature): MyJobState => ({ step: "signed", signature })),
    catchError(err =>
      of<MyJobState>({
        step: "error",
        error: err instanceof Error ? err : new Error(String(err)),
      }),
    ),
  );
```

`DmkCompatTransport` is a minimal `hw-transport` adapter — it only bridges
APDU exchanges since the DMK already owns the session lifecycle. Do **not**
call `transport.close()` from a job: the executor manages the session and
will tear it down on its own.

#### Avoid legacy `DeviceAction`s and `withDevice` from a job

DIE is **designed to replace** the legacy `DeviceAction` / `withDevice`
plumbing. When migrating a flow, prefer **rewriting** its device-side logic
as a job rather than wrapping a legacy `DeviceAction` inside one. The `Job`
is the new unit of reusable, observable device interaction; smuggling a
`DeviceAction` across the boundary defeats the purpose of the migration and
keeps the flow locked on the old machinery.

`withDevice` in particular is **redundant** inside DIE. Its only role was
"connect to a device by id, then hand a `Transport` to the callback" — but
in a job the device is already connected and the executor owns the live
session. There is nothing to connect, and `DmkCompatTransport` is all you
need when a `Transport` instance is genuinely required.

Recommended migration path when a flow currently relies on a legacy
`DeviceAction`:

1. Identify the device-side logic the `DeviceAction` actually performs (e.g.
   "open app, then call the signer, then read app config").
2. Re-implement it as a `Job` returning `Observable<JobState>`, calling DMK
   use cases directly — or ledgerjs signers via `DmkCompatTransport` when a
   `Transport` is still required.
3. Drop the `DeviceAction` and its `withDevice` host once the new job has
   parity.

### Pitfalls and common mistakes

#### Not handling `jobState: undefined` in the intent component

The intent component receives `jobState: undefined` until the job observable
emits its first value. If neither the job emits synchronously nor the
component handles the `undefined` case, the UI may break or render nothing.

Either emit an initial state synchronously in the job:

```typescript
const job: Job<MyState, MyInput> = ({ input }) =>
  fetchData(input).pipe(
    map(...),                                // async work follows
    startWith<MyState>({ step: "loading" }), // synchronous, immediate
  );
```

Or handle `undefined` in the component:

```tsx
if (!jobState) return <GenericLoadingIndicator />;
```

#### Transitioning while a job is still running

If the orchestrator changes `intent` or `deviceInitializationInput` while a job
observable is still active (hasn't completed or errored), the state machine
enters the terminal `invalidOperation` state. This is unrecoverable and
requires restarting the executor (`enabled` toggled off and on).

When this happens, the executor renders the platform-injected
`InvalidOperationComponent`, which should explain the bug state and offer a
close or restart path.

Common causes:

- Advancing the flow from `onResult` or `onIntentJobStateChanged` instead of
  `onIntentJobComplete`. The job may still be running when those callbacks
  fire.
- Leaving an interactive job waiting forever. If the observable never
  completes, the orchestrator is forced to bypass the completion contract. Emit
  callbacks in `JobState` so the component can resume or cancel the job, then
  complete the observable (see
  [Interactive jobs with callbacks in `JobState`](#interactive-jobs-with-callbacks-in-jobstate)).
- Calling a navigation callback (e.g. `goTo()`) from a UI button without
  first completing the job.

**Fix:** always ensure the job observable completes before transitioning. For
interactive jobs, callbacks emitted in `JobState` should resume or cancel the
job and let it complete. For async jobs, let the observable complete naturally
and react in `onIntentJobComplete`.

#### Changing `deviceInitializationInput` and `intent` in separate renders

If both need to change (e.g. switching app context for the next intent), they
**must** change in a single state update so they appear in the same render.
Otherwise the executor may briefly execute the new intent with stale context,
then error when the context update arrives. See
[Changing `deviceInitializationInput` and `intent` together](#changing-deviceinitializationinput-and-intent-together)
above for correct and incorrect examples.

#### Reusing the same `Intent` object reference

The hook detects intent changes by **reference equality**. If you mutate the
input on an existing object and pass it back, the executor will not see a
change and will not re-execute. Always call `createIntent()` to produce a
fresh object reference.

#### Forgetting `createIntent()`

Passing an `IntentPlatformDefinition` directly to the executor (without
wrapping it via `createIntent()`) will fail the TypeScript type check because
it is missing the `uuid` and `input` fields.

#### Heavy job emissions causing render pressure

Every observable emission triggers a React state update. Jobs that emit very
frequently (e.g. progress ticks every millisecond) will cause excessive
re-renders. Throttle or debounce emissions inside the job observable (e.g.
using RxJS `throttleTime` or `sampleTime`) to keep rendering performant.

#### Letting the job observable error instead of emitting an error state

If the job observable calls `observer.error()` (or throws), the executor
transitions to the generic `executingIntentError` phase, which renders the
platform-injected `IntentErrorComponent`. This component is shared across all
intents and cannot display intent-specific error details or recovery actions.

**Fix:** model errors as a variant of `JobState` and catch all exceptions
inside the observable:

```typescript
const job: Job<MyState, MyInput> = ({ input }) =>
  doWork(input).pipe(
    map((result): MyState => ({ step: "done", result })),
    catchError(err =>
      of<MyState>({
        step: "error",
        error: err instanceof Error ? err : new Error(String(err)),
      }),
    ),
    startWith<MyState>({ step: "loading" }),
  );
```

This way, the intent's own `component` renders the error with full context.

#### Non-idempotent `cancelIntentRequestId`

Setting `cancelIntentRequestId` to the **same** value twice does nothing. Each
cancellation request must use a **new** value (e.g. `crypto.randomUUID()`).

---

## How It Works

> For the full internal architecture, see
> [`docs/architecture.md`](./docs/architecture.md).

### Three-layer architecture

The implementation is split into three layers, each with a single
responsibility:

1. **`DeviceIntentExecutor`** (`src/DeviceIntentExecutor.tsx`) -- A thin React
   component. A pure rendering shell with zero business logic. It calls the
   hook, then renders the appropriate platform-injected component based on the
   returned phase.

2. **`useDeviceIntentExecutor`** (`src/useDeviceIntentExecutor.ts`) -- A React
   hook that bridges the React world (props, effects, callbacks) with the
   state machine. It translates prop changes into imperative SM actions and
   observes SM state changes to drive React state and invoke caller callbacks.

3. **`DeviceIntentExecutorStateMachine`**
   (`src/DeviceIntentExecutorStateMachine.ts`) -- A pure state machine
   implemented with XState v5. No React dependency. Fully testable in
   isolation. Owns all transition logic and manages job observable
   subscriptions internally.

### State machine lifecycle

See the full transition table and state machine diagram in
[`docs/architecture.md`](./docs/architecture.md).

### XState v5 and auto-cancellation

The state machine uses XState's `fromObservable` actor to invoke job
observables. When the machine exits the `intentExecution` state (due to
completion, error, intent change, disconnection, or cancellation), XState
**automatically unsubscribes** from the observable. This eliminates an entire
class of subscription-leak bugs.

### Hook orchestration of simultaneous prop changes

The hook uses a **single combined `useEffect`** watching both
`deviceInitializationInput` and `intent`. When both change in the same render, it
dispatches `reinitialize` **first**, then `setIntent`. The hook continues to pass the
latest `deviceInitializationInput` prop directly to rendering; the state machine only
receives the restart signal. This ordering guarantee ensures safe transitions from idle
(reinitialize moves to
`deviceInitialization`; the intent change is absorbed as a self-transition
that updates the stored intent without changing state).

### Callback refs for freshness

Callback props (`onExecutorStateChanged`, `onIntentJobStateChanged`, etc.) are
stored in refs. The state machine listeners are created once at SM construction
and read from these refs, so they always call the **latest** callback without
needing to recreate the SM when callbacks change identity.

### Device disconnection monitoring

A dedicated `useEffect` subscribes to the DMK device session state observable.
When the device status becomes `NOT_CONNECTED`, the hook dispatches
`deviceDisconnected` to the state machine, which transitions to
`connectionError` from any connected state. The subscription is cleaned up and
recreated whenever the connection result changes.

---

## Installation

This is an internal package. It is available to other packages in the monorepo via:

```json
{
  "dependencies": {
    "@features/platform-device-intent": "workspace:*"
  }
}
```
