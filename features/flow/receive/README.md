# @features/flow-receive

> [!CAUTION]
> **Status: UNSTABLE** — New package for the receive flow revamp; the API is still being designed.

Receive flow of Ledger Wallet, shared by Desktop and Mobile: the screen that shows an account's
receive address, and the screen shown while the device displays that address for verification.

The app keeps what is platform- or legacy-bound: picking the account, the Device Intent Executor
glue that verifies the address, clipboard, share sheet and navigation. It passes them in as props,
callbacks and ports.

## Where Receive still uses the legacy account

Once the new address screen has the parent `accountUUID` and the selected `assetId`, it reads
`receive`, `accountGate` and `assetGate`. For LINK on OP Mainnet, the coin-module source reads
the address and path from the descriptor and checks the token's parent network in the catalog.
Displaying and verifying this address requires neither a stored legacy `Account` nor a FullSync.

| Step | When the legacy account is still used |
| --- | --- |
| Enter the flow | The Desktop picker passes an `AccountLike` to resolve the target. Mobile looks up the parent's stored token subaccount when an old token ID cannot identify the asset on its own. Unsupported selections and a disabled `newReceiveFlow` flag can open the legacy flow. |
| Read the address | FullSync reads a legacy account when the coin-module source cannot serve the address. Bitcoin's next receive address and Zcash's shielded address use this fallback. |
| Show notices or act on a gate | The app loads the stored account when a family registers a Receive config or gate action. The Bitcoin Taproot notice still reads `legacyAccount.derivationMode`. Other examples include the Tezos delegation warning and XRP token activation. |
| Verify on device | EVM is currently the only loader that declares `normalizeDescriptorDeviceAddress`. Its silent wrong-device check and its displayed confirmation both use the descriptor path without supplying `derivationMode` to `getAddress`. For other families the device adapter looks up the account by `legacyId`. For example, XRP can display its descriptor address and still needs the stored account for verification. |

The [coin-module source](../../platform/account-source-coin-module/src/createCoinModuleSource.ts)
selects each data reader. The [device adapter](../../../libs/ledger-live-common/src/account/receiveVerifyAddress.ts)
independently selects the account used for verification.

## Layout

The verify hint state, the device verification state and its screens are in place;
the other screens land in follow-up tickets. Target layout, per the
[flow-package skill](../../../.agents/skills/flow-package/SKILL.md):

```text
src/
├── screens/
│   ├── Address/            # receive address screen
│   ├── AddressDisplayed/   # "Address securely displayed" and Got it, once the address is on the device
│   └── AddressMismatch/    # "This address doesn't match your Ledger", when the device returns another
├── copy/                   # i18n keys to labels, under the receiveAddress namespace
├── hooks/                  # device verification flow, executor view model and tracking
├── logic/                  # no React: verify guard, device request wiring, executor preparation
├── state/                  # verify hint slice, registered and persisted by the apps
├── tracking/               # the receive pages, sources and the properties every event carries
├── types.ts                # public contract
├── index.ts                # web barrel
└── index.native.ts         # native barrel
```

Each screen follows MVVM: `useXViewModel.ts` plus `XView.web.tsx` and `XView.native.tsx`.

## Public API

- `@features/flow-receive`: the main entry, resolved per platform through the `react-native`
  condition. It holds the receive family contract: each app's coin family implements
  `GetReceiveFamilyConfig` only where it differs from the defaults (notices, support, device models
  that cannot verify), and `resolveReceiveFamilyConfig` merges it and applies the
  `newReceiveFlow` excluded currency ids.
- `toReceiveTarget(accounts, accountId, assetId)` resolves a UUID or a legacy main account ID to
  the `ReceiveTarget` (`accountUUID`, `assetId`) in the accounts slice.
- `useReceiveNetwork(assetId)`: the asset and the coin of its network, the coin itself or a token's
  parent. The apps resolve the coin family and the service incidents from it.
- The flow holds the `AccountUUID` and the asset only, never the descriptor: the network comes
  from the asset, the screen reads `accountGate` and `assetGate` (for every asset, the native coin answers no
  gate), a family that sets `readsAccountExistence` gets the `accountExistence` read (it needs a
  sync, so nothing else pays for it), and a family reads what no account data kind serves from `legacyAccount`.
- `@features/flow-receive/types.mock`: `mockReceiveFamilyConfigInput`, for the families' tests.
- Device verification, around the apps' verify-address intent glue:
  - `canVerifyOnDevice(verification)` accepts `address` and `shieldedAddress` for display on the device.
  - `useVerifyAddressFlow()`: `start(selection)` mounts the verification (ignored while one runs);
    `onExit(outcome)` unmounts it, back to the address screen.
  - `useVerifyAddressExecutorViewModel(params, ports)`: what the app's `DeviceIntentExecutor`
    takes, `null` until it can mount. It exits early with `unsupported` or `failed`, and reads
    `ports` once, so an app can build them on each render.
  - `VerifyAddressExecutorPorts` binds account resolution, token catalog lookup,
    `getAddressOptions`, `getAddress`, device initialization and the intent screens to each app.

The verification only asks the device to show the address. Once it is there, "Address securely
displayed" asks the user to compare it with the address once pasted or shared, and **Got it**
(or closing) goes back to the address screen to copy it. If the user approves on the device first
and it returns another address, `AddressMismatch` warns them off it instead.

| Ending                                                   | Outcome       | Event                               | Operation                        |
| -------------------------------------------------------- | ------------- | ----------------------------------- | -------------------------------- |
| Address shown on the device, then **Got it** or closed   | `displayed`   | `button_clicked` `Got it` on Got it | succeeds                         |
| Same, after the user approved it on the device           | `verified`    | `addressverification_completed`     | succeeds                         |
| Device returned another address, mismatch screen closed  | `mismatch`    | the screen's `button_clicked`       | `ERROR`, `outcome: mismatch`     |
| Unsupported, before or by the device                     | `unsupported` | `receive_verification_unsupported`  | succeeds, `outcome: unsupported` |
| Job error, or a failing executor error screen closed     | `failed`      | none                                | `ERROR`, with the job error      |
| Preparation failed (account, token, init input)          | `failed`      | none                                | `ERROR`, with its error          |
| Left before the address was shown, or on a fixable error | `dismissed`   | `receive_verification_dismiss`      | `ABANDONED`                      |

Every ending goes back to the address screen, which sends its `Receive - Confirmation` page again,
with `isVerified` once the user approved the address on the device. The verification sends the
`Receive - Verify Address Confirmation` page once the device step is ready. Its events, the intent
screens' buttons included (they get it as the intent's `extraProps`), carry `page`, `flow: receive`,
`asset` (the currency id), `network` and the flow's `source`. A terminal result wins over a later
error screen. Each attempt forgets the previous refusal, job error and shown address.

Two Datadog RUM operations follow the flow, through `@shared/observability-operations`:
`receive_address`, derived from the address screen's state until an address, a gate or a
sanctioned address shows (a read error fails it, a Retry starts the next attempt, leaving first
abandons it), and `receive_verify_address`, from **Verify** to the endings above. A refusal on the
device then leaving ends it as `ABANDONED` with `outcome: refused`.

The executor stays locked while the address is requested (`verifying`), then lets the user leave.

Before displaying an address, the executor checks that the connected Ledger derives the expected
address at the requested path. For a Zcash shielded address, it checks the account's transparent
address first and then asks the device to display the shielded address.

- `@features/flow-receive/state`: the `receiveVerifyHint` slice, whether the user has already
  seen the hint pointing at **Verify**. The apps register its reducer under `receiveVerifyHint`
  and persist `receiveVerifyHintPersistedSelector` under their own `receiveVerifyHint` storage
  key, restored with `restoreReceiveVerifyHint`.

The barrels hold `export *` lines only, per the
[package-public-api skill](../../../.agents/skills/package-public-api/SKILL.md).
