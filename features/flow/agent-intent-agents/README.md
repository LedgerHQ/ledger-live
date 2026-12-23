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
  onClose={leaveAgents}
/>
```

When the agents cannot be loaded, the error page offers Try again, and Close when `onClose` is given.

The empty state shows the agent setup prompt of `@ledgerhq/agent-intent-sdk` for `agentAppUrl`, example prompts copied through `onCopyPrompt`, and how it works, with `onHowItWorks` under the security model card. Pulling it down refetches the agents, so one enrolled on the web shows up. The "+" button is offered as soon as the list has loaded, empty or not.

`AddAgent` shows the same prompt behind the list's "+" button.

`AgentEnrollment` reviews the agent of an enrollment or recovery link, then runs its steps one by one: reach the agent, approve on the device, save its profile and deliver the result:

```tsx
<AgentEnrollment
  search={linkQuery}
  port={{ validateLink, startEnrollment }}
  onDone={backToAgents}
  onOpenAgent={openAgent}
  headerHeight={headerHeight}
  scrollY={scrollY}
/>
```

The review writes its scroll to the app's shared value `scrollY`, so the app's back button moves with the top bar.

The steps follow `createAgentEnrollment` of `@features/platform-agent-intent`, with `runDeviceSteps` and `reject` already bound to the device session and the agent's access by the app. `runDeviceSteps({ name })` gets the name the user confirmed, which the device saves as the agent's member name, and reports the name it used; `saveProfile({ iconRef, description })` gets the edited description and the image to save: the name sheet can draw another one (`pickAnotherAgentAvatar`). A recovered agent with a saved image keeps it, so no `iconRef` is sent. Without `startEnrollment` the approval stays disabled. Once the device steps succeed, or a reject is refused, Reject is no longer offered, the name can't be edited and the approval only retries the profile; after a failed device step, the name stays fixed and the screen shows it when `fixedName()` reports one, also when a later step was refused; a `reject` refused with `AgentEnrollmentCommittedError` keeps the review open instead of leaving. `previewAgentLink` reads a link without checking its signature: only for display until `validateAgentLink` is available.
