# @features/platform-agent-intent

> [!CAUTION]
> **Status: UNSTABLE**. New package, in active development.

Agent Intent logic and UI shared by the Agent Intent flows:

- `@features/platform-agent-intent`: headless display logic: agent names and avatars, intent summaries and amounts.
- `@features/platform-agent-intent/native`: React Native components: agent avatar, agent source logo, intent row, loading and error states.
- `@features/platform-agent-intent/swap`: headless swap preparation and the swap provider table.
- `@features/platform-agent-intent/testing`: `renderWithProviders` for the flows' tests.

An agent is drawn with the agent mark of agent-intent-frontend, read from its profile's `iconRef`. An asset's ticker is guessed from its Ledger id and a token send counts as unavailable, until the asset catalog is wired in.

## Swap preparation

```ts
const { craftParameters } = await prepareSwap(operation, ports, signal);
```

It fetches a fresh quote and the provider's transaction through the host's `SwapPreparationPorts`, as agent-intent-frontend does. A transaction whose router or native value doesn't match the quote, or a swap that needs an approval first, throws `SwapBlockedError` with a `reason`.
