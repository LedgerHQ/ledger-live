# @domain/entity-agent-intent-identity

> [!CAUTION]
> **Status: UNSTABLE**. New package, in active development.

The Agent Intent identity of a Ledger Wallet instance: its App-18 member credentials and the
trustchain they belong to, one record per environment (production, staging). The flow that creates
and checks it lives in `@features/platform-agent-intent`.
