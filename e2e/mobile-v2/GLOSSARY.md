# Ledger Wallet Mobile e2e (WDIO)

The WDIO end-to-end suite: **Specs** drive the app through Appium, with a **Host bridge** into the app and **Speculos** for the Ledger device.

## Tests

**WDIO**:
WebdriverIO, the e2e framework of the suite.
_Avoid_: WebDriver, Appium suite

**Spec**:
One spec file: the unit selected by the CI filter and reported.
_Avoid_: test file, test

**Runner**:
A shared file that many **Specs** delegate to, holding the steps and assertions they run.
_Avoid_: scenario, test runner

**Page object**:
A class in `pages/` that owns the selectors, atomic UI actions, and assertions for one screen or component.
_Avoid_: screen object, POM

**Flow**:
A module in `flows/` that orchestrates a reusable workflow across multiple **Page objects**.
_Avoid_: helper

**ElementHandle**:
The single gateway for every element interaction, owning timeouts and handling automatic **Context** switching.
_Avoid_: locator, element wrapper

## Context & hybrid app

**Context**:
The active Appium execution target — either native (`NATIVE_APP`) or a **Webview** — owned by the `context/` helpers, the sole path that tracks it and switches it safely.
_Avoid_: session, driver

**Webview**:
A web surface embedded in the app (such as a Live App), declared once on its **Page object**.
_Avoid_: web page, browser

**Native View**:
A screen rendered by the app itself, reached through the native **Context**.

## Parallel execution & runtime

**Launcher**:
The single top-level WDIO process of a run: it starts the Appium instances and spawns a **Worker** per **Spec**.
_Avoid_: main process

**Worker**:
A child process that runs one **Spec** with its own Appium session.
_Avoid_: instance, thread

**WorkerPool**:
The **Launcher**-side pool that acquires and releases emulator/simulator capabilities across parallel **Workers**.
_Avoid_: device pool, emulator pool

**Host bridge**:
The per-**Worker** WebSocket server (`bridge/server.ts`) that talks directly to the app under test to load **Userdata**, override feature flags, and keep the app in sync.
_Avoid_: WS server

**Exclusive lock**:
The cross-run lock on a QAA account or shared state that a **Spec** declares while it loads (`utils/ExclusiveLock.ts`). `services/ExclusiveLockService.ts` takes it before the app starts, or moves the **Spec** to the end of the queue while it is busy.
_Avoid_: broadcast lock, account lock

## Setup & device emulation

**Userdata**:
The deterministic initial state a **Spec** loads into the app: the base in `utils/userdata.ts`, with an optional fixture from `userdata/` and the spec's overrides merged over it.
_Avoid_: app state

**InitializationManager**:
The setup orchestrator (`utils/InitialisationManager.ts`) that brings a **Spec**'s environment to its starting state: **Userdata**, **Speculos** devices and app configuration.
_Avoid_: setup manager, bootstrapper

**Speculos**:
The Ledger hardware device emulator launched for a **Spec** (`utils/SpeculosUtils.ts`) to simulate on-device actions and signing.
_Avoid_: device mock, simulator

**Setup budget**:
The bounded time window (`utils/SpeculosSetupBudget.ts`) within which **InitializationManager** and **Speculos** readiness must complete so setup never outlives the **Spec**'s timeout.
_Avoid_: setup timeout, deadline
