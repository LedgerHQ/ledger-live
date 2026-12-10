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

The empty state shows the agent setup prompt for `agentAppUrl`, which asks the agent for the enrollment link with the `ledgerwallet://agent-intent` base so it opens in Ledger Wallet.

`AddAgent` shows the same prompt behind the list's "+" button.

`AgentEnrollment` reviews the agent of an enrollment or recovery link, then runs its steps one by one: reach the agent, approve on the device, save its profile and deliver the result:

```tsx
<AgentEnrollment
  search={linkQuery}
  port={{ validateLink, startEnrollment }}
  onDone={backToAgents}
  onOpenAgent={openAgent}
/>
```

The steps follow `createAgentEnrollment` of `@features/platform-agent-intent`, with `runDeviceSteps` and `reject` already bound to the device session and the agent's access by the app. Without `startEnrollment` the approval stays disabled. Once the device steps succeed, Reject is no longer offered and the approval only retries the profile; a `reject` refused with `AgentEnrollmentCommittedError` keeps the review open instead of leaving. `previewAgentLink` reads a link without checking its signature: only for display until `validateAgentLink` is available.
