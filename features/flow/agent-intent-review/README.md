# @features/flow-agent-intent-review

> [!CAUTION]
> **Status: UNSTABLE**. New package, in active development.

The Agent Intent review screen of Ledger Wallet Mobile: one pending intent with its amounts and, for a swap, its provider.

```tsx
<IntentRequest
  intentId={intentId}
  onTitleChange={setTitle}
  onReview={review}
  onReject={reject}
  trackUsdRates={trackUsdRates}
/>
```

A swap provider's icon comes from the Ledger CDN, as in agent-intent-frontend.
