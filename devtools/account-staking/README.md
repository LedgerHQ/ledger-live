# @devtools/account-staking

> [!WARNING]
> **Status: UNSTABLE** — DevTools inspector for the `staking` account-data kind.

The staking kind of each account (`@domain/entity-account-staking`): its summary totals (`delegated`, `activating`, `unbonding`, `withdrawable`, `inactive`, `pendingRewards`), individual positions, redelegations, the source that answered, the last error, and a button to read it again.

Renders its data with the `StakingView` brick of `@devtools/account-bricks` ([import boundaries](../../.claude/skills/devtools-import-boundary/SKILL.md)). Its props come from `useAccountStakingToolProps` in `@devtools/bindings`.
