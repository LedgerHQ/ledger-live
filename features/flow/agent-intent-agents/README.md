# @features/flow-agent-intent-agents

> [!CAUTION]
> **Status: UNSTABLE**. New package, in active development.

The Agent Intent agents list of Ledger Wallet Mobile, with its empty state. It reads the BFF through `@domain/api-agent-intent` and takes app navigation as callbacks:

```tsx
<Agents
  onOpenAgent={openAgent}
  onCopyPrompt={copy}
  onHowItWorks={openGuide}
  onAddAgentAvailabilityChange={showAddButton}
/>
```
