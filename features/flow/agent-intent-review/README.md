# @features/flow-agent-intent-review

> [!CAUTION]
> **Status: UNSTABLE**. New package, in active development.

The Agent Intent review screen of Ledger Wallet Mobile: one intent with its amounts and, for a swap, its provider. A pending intent shows the balance of the sending account and offers Review and Reject; a resolved one shows its state and a link to its transaction in the explorer.

```tsx
<IntentRequest
  intentId={intentId}
  onTitleChange={setTitle}
  onReview={review}
  onReject={reject}
  onOpenUrl={openUrl}
  trackUsdRates={trackUsdRates}
  estimatedFeeInBaseUnits={fee}
/>
```

The app estimates the network fee, in the smallest unit of the network's coin; the screen shows it in USD, or in the coin while its rate is unknown.

A swap provider's icon comes from the Ledger CDN, as in agent-intent-frontend.
