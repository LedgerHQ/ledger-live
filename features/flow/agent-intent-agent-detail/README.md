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
  trackUsdRates={trackUsdRates}
/>
```

```tsx
<AgentHistory agentPubkey={agentPubkey} onOpenIntent={openIntent} trackUsdRates={trackUsdRates} />
```
