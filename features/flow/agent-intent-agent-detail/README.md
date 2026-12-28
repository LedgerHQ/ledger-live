# @features/flow-agent-intent-agent-detail

> [!CAUTION]
> **Status: UNSTABLE**. New package, in active development.

The Agent Intent agent detail of Ledger Wallet Mobile: the agent's profile, its intent counts from the BFF, its pending proposals and the history of its resolved requests.

```tsx
<AgentDetail
  agentPubkey={agentPubkey}
  onTitleChange={(name, iconRef) => setTopBar(name, iconRef)}
  onOpenIntent={openIntent}
  onViewHistory={openHistory}
  trackUsdRates={trackUsdRates}
  headerHeight={headerHeight}
  scrollY={scrollY}
/>
```

`scrollY` is a shared value of the app: the page writes its scroll to it, and the app's top bar (`AgentTopBarTitle` and `AgentTopBarButton` of `@features/platform-agent-intent/native`) collapses with it.

```tsx
<AgentHistory agentPubkey={agentPubkey} onOpenIntent={openIntent} trackUsdRates={trackUsdRates} />
```
