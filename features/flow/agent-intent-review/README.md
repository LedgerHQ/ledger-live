# @features/flow-agent-intent-review

> [!CAUTION]
> **Status: UNSTABLE**. New package, in active development.

The Agent Intent review screen of Ledger Wallet Mobile: one intent with its amounts and, for a swap, its provider. A pending intent offers Review and Reject; a resolved one shows its state and a link to its transaction in the explorer.

```tsx
<IntentRequest
  intentId={intentId}
  onTitleChange={setTitle}
  onReview={review}
  onReject={reject}
  onOpenUrl={openUrl}
  trackUsdRates={trackUsdRates}
/>
```

A swap provider's icon comes from the Ledger CDN, as in agent-intent-frontend.
