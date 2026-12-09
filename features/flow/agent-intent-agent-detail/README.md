# @features/flow-agent-intent-agent-detail

> [!CAUTION]
> **Status: UNSTABLE**. New package, in active development.

The Agent Intent agent detail of Ledger Wallet Mobile: the agent's profile, its intent counts from the BFF, its pending proposals and the history of its resolved requests.

```tsx
<AgentDetail
  agentPubkey={agentPubkey}
  onTitleChange={setTitle}
  onOpenIntent={openIntent}
  onViewHistory={openHistory}
  onRemove={openRemoval}
  trackUsdRates={trackUsdRates}
/>
```

`onViewHistory` and `onRemove` are optional: without them, the page shows no "View history" or "Remove agent" button.

```tsx
<AgentHistory agentPubkey={agentPubkey} onOpenIntent={openIntent} trackUsdRates={trackUsdRates} />
```
