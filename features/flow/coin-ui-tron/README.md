# @features/flow-coin-ui-tron

> [!CAUTION]
> **Status: UNSTABLE.** First family of the coin UI building block, see `@features/platform-coin-ui`.

The Tron coin UI, keyed by `AccountUUID`: `createTronCoinUI(host)` returns a `CoinUI` with `accountDetail.BalanceSummary` and `Delegations`, `accountActions.useAccountActions` (the stake action) and `receive.addressConfig` (inactive account notice), plus the view models the legacy desktop views still in the app read (`useTronBalanceSummary`, `useTronVotes`, `useOpenStaking`).

Generic needs (amount formatting, discreet mode, explorer URLs, earn availability and wording, navigation to the earn and stakekit journeys) come from `useCoinUIHost()`. `TronCoinUIHost` only declares Tron network data: the Super Representatives. Staking analytics live here with `@shared/analytics`. Data is read with `useAccountData` (`balance`, `tron:resources`, `accountStatus`).

Web only for now: the native slots render nothing.
