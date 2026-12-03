# @features/flow-agent-intent-hub

> [!CAUTION]
> **Status: UNSTABLE**. New package, in active development.

The Agent Intent screens of Ledger Wallet Mobile, native only for now: the agents list with its empty state.

The screen reads the BFF through `@domain/api-agent-intent` and takes app navigation as callbacks:

```tsx
<Agents
  formatDate={formatDate}
  onOpenAgent={openAgent}
  onCopyPrompt={copy}
  onHowItWorks={openGuide}
  onAddAgentAvailabilityChange={showAddButton}
/>
```

An agent is drawn with the agent mark of agent-intent-frontend, read from its profile's `iconRef`.
