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
  onCopyPrompt={copyPrompt}
  removal={{ removeAgentAccess, onRemoved: goBackToAgents }}
  trackUsdRates={trackUsdRates}
/>
```

`onViewHistory` and `removal` are optional: without them, the page shows no "View history" or "Remove agent" button. "View history" shows only once the agent's history has an intent, and with no pending intent the page shows example prompts that `onCopyPrompt` copies. `removal` runs the two-step removal in a sheet: `removeAgentAccess` (the device adapter the app injects) removes the agent's access, then the page deletes its profile and calls `onRemoved`. When it rejects with an error named `UserRefusedOnDevice`, the sheet shows the refusal as info; any other rejection shows as a failure.

```tsx
<AgentHistory agentPubkey={agentPubkey} onOpenIntent={openIntent} trackUsdRates={trackUsdRates} />
```
