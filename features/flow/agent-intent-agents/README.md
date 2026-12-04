# @features/flow-agent-intent-agents

> [!CAUTION]
> **Status: UNSTABLE**. New package, in active development.

The Agent Intent agents list of Ledger Wallet Mobile, with its empty state. It reads the BFF through `@domain/api-agent-intent` and takes app navigation as callbacks:

```tsx
<Agents
  agentAppUrl="https://app.agents.ledger.com"
  onOpenAgent={openAgent}
  onCopyPrompt={copy}
  onHowItWorks={openGuide}
  onAddAgentAvailabilityChange={showAddButton}
/>
```

The empty state shows the agent setup prompt of `@ledgerhq/agent-intent-sdk` for `agentAppUrl`.
