# @features/flow-agent-intent-agent-detail

> [!CAUTION]
> **Status: UNSTABLE**. New package, in active development.

The Agent Intent agent detail of Ledger Wallet Mobile: the agent's profile, its intent counts from the BFF, its pending proposals, the history of its resolved requests and its removal.

```tsx
<AgentDetail
  agentPubkey={agentPubkey}
  onTitleChange={setTitle}
  onOpenIntent={openIntent}
  onViewHistory={openHistory}
  removal={{ removeAgentAccess, onRemoved: goBackToAgents }}
  trackUsdRates={trackUsdRates}
/>
```

`onViewHistory` and `removal` are optional: without them, the page shows no "View history" or "Remove agent" button. `removal` runs the two-step removal in a sheet: `removeAgentAccess` (the device adapter the app injects) removes the agent's access, then the page deletes its profile and calls `onRemoved`.

```tsx
<AgentHistory agentPubkey={agentPubkey} onOpenIntent={openIntent} trackUsdRates={trackUsdRates} />
```
