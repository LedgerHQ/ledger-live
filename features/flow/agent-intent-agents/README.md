# @features/flow-agent-intent-agents

> [!CAUTION]
> **Status: UNSTABLE**. New package, in active development.

The Agent Intent agents list of Ledger Wallet Mobile, with its empty state. It reads the BFF through `@domain/api-agent-intent` and takes app navigation as callbacks:

```tsx
<Agents
  canListAgents={hasIdentity}
  isLoadingIdentity={isLoadingIdentity}
  onConnectLedger={connectLedger}
  agentAppUrl="https://app.agents.ledger.com"
  onOpenAgent={openAgent}
  onCopyPrompt={copy}
  onHowItWorks={openGuide}
  onStatusChange={updateHeader}
  onClose={leaveAgents}
  headerHeight={headerHeight}
/>
```

`onStatusChange` tells the app what the page shows (`loading`, `error`, `empty` or `ready`), so it can set the title and the "+" button. `headerHeight` keeps the content below a transparent header, which the halftone of the empty state runs behind.

When the agents cannot be loaded, the error page offers Try again, and Close when `onClose` is given.

The empty state shows the agent setup prompt of `@ledgerhq/agent-intent-sdk` for `agentAppUrl`, example prompts copied through `onCopyPrompt`, and how it works, with `onHowItWorks` under the security model card. Pulling it down refetches the agents, so one enrolled on the web shows up. Without `canListAgents` (no Agent Intent identity yet) the list is not read: the empty state shows at once.

A user who already has agents loads them from the empty state: its link opens a sheet, then `onConnectLedger` adds this wallet on the Ledger and resolves to the outcome. When connected, the page loads that Ledger's agents. When it has none, a sheet offers the prompt or another Ledger, which calls `onConnectLedger` again. A failure shows the error page, and `wrong-ledger` the Ledger Sync text for another seed: both offer another attempt, with the keys of the failed one, and Close goes back to the empty state. A cancel stays on the empty state. `isLoadingIdentity` shows the loading page from the confirmation on the Ledger until the identity is stored.

`AddAgent` is the sheet behind the list's "+" button, with the same prompt. The sheet closes once `onCopyPrompt` resolves to `true`, and stays open when the copy failed:

```tsx
<AddAgent
  isOpen={isAddAgentOpen}
  onClose={closeAddAgent}
  agentAppUrl="https://app.agents.ledger.com"
  onCopyPrompt={copy}
/>
```

`AgentEnrollment` reviews the agent of an enrollment or recovery link, then runs its steps one by one: reach the agent, approve on the device, save its profile and deliver the result:

```tsx
<AgentEnrollment
  search={linkQuery}
  port={{ canListAgents, validateLink, startEnrollment }}
  onDone={backToAgents}
  onOpenAgent={openAgent}
/>
```

The steps follow `createAgentEnrollment` of `@features/platform-agent-intent`, with `runDeviceSteps` and `reject` already bound to the device session and the agent's access by the app. Without `startEnrollment` the approval stays disabled. Without `canListAgents` the review does not read the agents list. A `runDeviceSteps` rejected with `AgentLedgerSyncRequiredError` goes back to the review with no error, while the app turns on Ledger Sync. Once the device steps succeed, Reject is no longer offered and the approval only retries the profile; a `reject` refused with `AgentEnrollmentCommittedError` keeps the review open instead of leaving. `previewAgentLink` reads a link without checking its signature: only for display until `validateAgentLink` is available.
