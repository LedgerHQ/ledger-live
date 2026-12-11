# @features/platform-key-ring

> [!CAUTION]
> **Status: UNSTABLE.** New package, not published yet. No app uses it yet.

This package is the trust part of the key ring stack: with `@features/platform-wallet-sync` (data) and `@features/platform-ledger-sync` (product logic), on `@domain/entity-key-ring` and `@domain/entity-wallet-sync` (state). Dependency direction: the data and product packages depend on it; among those packages it depends only on `@domain/entity-key-ring`.

The trust package of Ledger Wallet: the only package that talks to the Ledger Key Ring Protocol.
Apps and features reach the key ring through its protocol-agnostic API; today one adapter
runs it on the v1 SDK (`@ledgerhq/ledger-key-ring-protocol`), and a v2 adapter on the device-sdk
kit will replace it without changing the callers.

## What it exposes

| Export | Use |
|---|---|
| `KeyRingClient` | The port: activate (create or join), restore, list, add (QR pairing) and remove members, destroy, Cloud Sync streams, lifecycle, service status |
| `createKeyRingClient(config)` | Builds the app's client at the composition root, on the store's runtime; `client.forDeviceSession` binds it to one DIE device session |
| `keyRingRuntimeExtra`, `readKeyRingRuntime`, `KeyRingRuntimeMissingError` | The key ring runtime (where the member key is read, generated and reset) in the store's thunk `extraArgument`, built once per store |
| `selectKeyRingSession` | The opaque session of this instance, passed to every client operation |
| `commitKeyRingTree`, `commitKeyRingMemberKey`, `importPersistedKeyRingState`, `resetKeyRingState`, `selectPersistedKeyRingState` | Store the opaque results, load and save the persisted state (opaque `KeyRingPersistedState`, same JSON as v1) |
| `KeyRingStream` | Authentication and encryption on one key tree stream, for Cloud Sync |
| `client.lifecycle` | `onKeyRotation(handler)` for the Cloud Sync re-encryption, `subscribe(listener)` for key rotated, member removed and reset |
| `createKeyRingIdentityProvider` | The `@ledgerhq/auth` identity provider for API authentication. It takes the store's runtime only and reads the member key and the key tree from the same state in one read. It returns `@ledgerhq/auth`'s `IdentityProvider` as is, because the apps' `AuthSDK` takes that type: the third place a library shows in an export, next to `./v1` and `./devtools`. It goes away when an `IdentityProvider` of our own sits in a `shared/` package, or when the apps stop taking it from `@ledgerhq/auth` |
| `getKeyRingDeviceRequirement`, `getKeyRingDeviceInitialization` | What the device must provide (v1: the device app of the key ring backend), and the device initialization: an app request, or an OS feature reported with `keyRingDeviceUnsupportedFailure` |
| `KeyRingError` and subclasses, `classifyKeyRingError`, `isKeyRingError`, `toKeyRingError`, `keyRingErrorForDisplay` | Typed errors by category, and the error to hand to an error screen |
| `addMemberIntentDefinition`, `removeMemberIntentDefinition` and their types | Device intents for the Device Intent Executor |

Subpaths:

| Subpath | For |
|---|---|
| `@features/platform-key-ring/schema` | The Zod schemas and the branded ids (`KeyRingMemberIdSchema`). It loads no protocol library, so a test fixture can build an id with `parse` |
| `@features/platform-key-ring/store` | The app store files: state actions, session selectors, persistence, the runtime extra, identity provider. It loads neither the client nor the device intents |
| `@features/platform-key-ring/v1` | The composition root only: `createKeyRingV1DeviceBridge`, how the v1 adapter reaches devices. Its input takes the protocol library's `WithDevice` as is: the second place the library shows in an export, next to `./devtools`. It goes away with the v1 adapter |
| `@features/platform-key-ring/devtools` | Debug screens: the raw protocol SDK, the debug store writes and the raw key readers (`selectDebugKeyRingTree`, `selectDebugKeyRingMemberKey`). `KeyRingDebugSdk` is the v1 SDK type, the first place the protocol library shows in an export, until the v2 adapter replaces it |
| `@features/platform-key-ring/testing` | Tests: an auth challenge, an attestation, a fake client, a tree update fixture |

## Layout

| Folder | Holds |
|---|---|
| `schema.ts`, `types.ts`, `errors.ts` | The vocabulary: Zod schemas, inferred types and ports, typed errors |
| `client/` | The composition root: `createKeyRingClient` and the device session helpers |
| `state/` | The session selector, the runtime extra and the actions that store key ring results |
| `auth/` | The API auth identity provider |
| `device/` | The device requirement |
| `debug/` | The debug tools of the `devtools` subpath |
| `intents/` | The add and remove member device intents and their job states |
| `internals/` | Private: opaque handles, the runtime, the v1 member key, the lifecycle hub, the v1 adapter |
| `store.ts`, `v1.ts`, `devtools.ts`, `testing.ts` | Subpath entries |

## Rules

- Key material never leaves this package. The member key, the key tree and its stream encryption key sit in the
  `trustchain` slice of `@domain/entity-key-ring` (v1 storage), read only here through
  `selectKeyRingSecrets`. Results that change the key tree are opaque values the app stores with
  `commitKeyRingTree`.
- Every operation fails with `KeyRingError`s that keep the protocol message. Callers branch on
  `classifyKeyRingError`; error screens show `keyRingErrorForDisplay(error)`, which keeps the
  existing translations (both apps translate key ring errors by their v1 names).
- The member key is generated and read by the key ring runtime of the store, so the thunks, the
  identity provider and the client reach it through that runtime. The runtime keeps the key in the
  `trustchain` slice, so a boot import or a reset stores the new key within its dispatch.
  `internals/v1/memberKey.ts` generates it the way v1 always did.
- One exception, v1 only: the v1 SDK signs with the raw member key, so the v1 identity provider and
  the SDK calls of the v1 client read it from the slice, inside `internals/v1` only.
- Both apps ban the v1 packages; this package is the only one that depends on them.
