# @features/flow-pay-card-assets

> [!CAUTION]
> **Status: UNSTABLE** — In active development; API may change.

Pay tab **Assets** list for the card: the wallets linked to the card, with name, ticker, icon,
crypto amount, and countervalue.

Data comes from [`@features/flow-pay-card-wallets`](../pay-card-wallets/README.md). The section hides
while nobody is signed in (`useIsCardSignedIn` from
[`@features/flow-pay-card-auth`](../pay-card-auth/README.md)). Pricing stays with the host: rates live
in each app, so callers pass `currencies`, `getCounterValue`, and `formatCountervalue`.

## Usage

```tsx
import { CardAssets } from "@features/flow-pay-card-assets/web";

<CardAssets
  currencies={currencies}
  getCounterValue={getCounterValue}
  formatCountervalue={formatCountervalue}
/>;
```

## Public API

| Entry | Exports |
| --- | --- |
| `.` | `useCardAssetsViewModel`, `useCardWalletsTotal`, `selectCardWalletsTotal`, and the types (`CardAssetsProps`, `CardAssetRow`, `CardAssetsViewModel`, ...) |
| `./web` | `CardAssets`, the container that renders the list and its dialogs |
| `./native` | `CardAssetsView` (takes a `CardAssetsViewModel`), `CardAssetDetailsDrawer`, `CardAssetDetailsWithdrawDrawer`, `CardAssetTransactionDetailDrawer`, `CardAssetsManageDrawer`, each with its props type |

On web, the orchestrator ([`@features/flow-pay-card`](../pay-card/README.md)) mounts `CardAssets`
when the host passes `assets`. On native, the native view renders the list only: the host calls
`useCardAssetsViewModel`, renders `CardAssetsView`, and mounts the drawers in its own sheet
([`@features/flow-pay-card-details`](../pay-card-details/README.md)).

The orchestrator reads `useCardWalletsTotal(assets, isSignedIn)` for the balance on the card face:
the provider answers no total, so it sums what the same wallets query already carries. A wallet
nothing could price adds nothing to it.

## Dialogs and history

Tapping a row opens `CardAssetDetailsDialog`; "Withdraw" opens `CardAssetDetailsWithdrawDialog` on
top of it, and closing the withdraw dialog returns to the details one.

The details dialog previews the asset's last 3 transactions. With none, it drops the Transactions
header and shows Card's empty state instead — the contacts layout, a `CreditCard` `Spot` above
`payTab.cardTransactions.history.empty.title` ("No card transactions yet").
There is no server-side asset filter: the view model filters the fetched list with
`isCardTransactionFundedBy` from
[`@features/flow-pay-card-transactions`](../pay-card-transactions/README.md), the one predicate the
history route uses too. Unknown `currency`/`network` pairs list nothing.

"Transactions" hands the asset back through `onShowHistory` and closes the dialogs: history is a host
route, not a dialog. In Ledger Wallet Desktop that route is `/history?tab=card&asset=<ticker>`, the
existing card history page ([`@features/flow-pay-card-transactions`](../pay-card-transactions/README.md)),
which the `asset` param scopes to one asset. There is no asset-specific history component.

## MVVM

- `useCardAssetsViewModel` (public, in `.`) reads linked wallets and builds rows.
- `CardAssetsView.web.tsx` / `CardAssetsView.native.tsx` are the presentational views. The web view
  renders its dialogs itself; the native one renders the list only.
- `CardAssets` (web only) wires the hook to the web view.

## Drag to reorder (native)

`CardAssetsManageDrawer` sorts the rows with the internal `components/SortableList`, a wrapper
around `react-native-sortables`. The package owns that library. Its types stay inside the wrapper,
so the library can change without touching the drawer. `react-native-reanimated` and
`react-native-gesture-handler` come from the app. The web dialog uses dnd-kit.

- `SortableList`: `data`, `keyExtractor`, `renderItem({ item, index, isActive, isMovePending })`, and
  `onReorder({ key, fromIndex, toIndex })`. `onReorder` runs when an item is released on another
  index, not when it lands where it started. Apply the move to `data`: the list waits for the
  moved order, however many renders it takes to arrive, and a later rollback to the old order is
  followed as it is. To refuse a move without changing `data`, return `false`, or a promise that
  resolves to `false` or rejects: the list rebuilds from `data`, so the screen never keeps an
  order the caller does not hold. The list does not report a rejected promise: handle and log
  errors in `onReorder`. Until the moved order arrives, `isMovePending` is true for the dropped
  item, so the caller can show progress. Drops that follow each other quickly share the wait: the
  first new order that arrives clears all their marks. A refused move clears them too: the rebuilt
  list shows `data` as it is, so no row waits for an order any more.
- `SortableListHandle`: wrap the drag handle. Only the handle starts a drag, after a long press
  (`dragActivationDelay`, 200 ms by default).
- `SortableListItemShadow`: a shadow that fades in while the item is dragged (`opacity` and
  `radius` on iOS, `elevation` on Android).

While an item is dragged it scales to `activeItemScale` (1.03 by default). The other items keep
their look, the item stays inside the list, and the list does not scroll.

## Testing

`src/testing/moduleMock.native.ts` is a double for the `components/SortableList` modules. It
renders every item at rest, in data order, with no gesture. A test that renders the manage drawer
mocks both wrapper modules with it and drives a drop through the props:

```tsx
jest.mock("../components/SortableList/SortableList", () =>
  jest.requireActual("../testing/moduleMock"),
);
jest.mock("../components/SortableList/SortableListItemShadow", () =>
  jest.requireActual("../testing/moduleMock"),
);

act(() => screen.UNSAFE_getByType(SortableList).props.onReorder({ key, fromIndex, toIndex }));
```

The wrapper's own tests render it against the `react-native-sortables` mock of
[`@support/jest/features-flow`](../../../support/jest/features-flow/README.md), which the native
project of every flow package gets. The real library runs in
the Ledger Wallet Mobile integration test of the manage drawer
(`apps/ledger-live-mobile/src/mvvm/features/PayTab/__integrations__/PayCardAssetsManage.integration.test.tsx`).

## Structure

Every `index.*` is a pure barrel (`export *` only).

```text
pay-card-assets/
├── package.json
└── src/
    ├── index.ts                  # `.`: hooks, selector, types
    ├── web/index.web.ts          # `./web`: CardAssets
    ├── native/index.native.ts    # `./native`: native view and drawers
    ├── CardAssets.web.tsx
    ├── CardAssetsView.web.tsx
    ├── CardAssetsView.native.tsx
    ├── CardAsset*Dialog.web.tsx  # internal web dialogs
    ├── CardAsset*Drawer.native.tsx
    ├── useCardAssetsViewModel.ts
    ├── useCardWalletsTotal.ts
    ├── components/SortableList/  # internal native drag-to-reorder list
    ├── testing/                  # test double for components/SortableList
    ├── selectors/
    └── types.ts
```
