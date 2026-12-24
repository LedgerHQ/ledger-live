# @features/platform-observability-redaction

> [!CAUTION]
> **Status: UNSTABLE**. New package, in active development.

Removes identifiers from URLs and texts before an app reports them to an observability tool, such
as the resources of a RUM session or an error message. It knows the URL shapes of the Ledger and
blockchain APIs the wallets call, and has no dependency on a vendor SDK: each app applies it in its
own SDK wiring.

## Main exports

- `scrubResourceUrl(url)` replaces each identifier with `[redacted]`:
  - the path segment after a key such as `/address/`, `/accounts/` or `/delegators/`, unless it is
    a fixed route such as `/balances/stx` or `/addresses/utxos`;
  - the value of a query parameter whose key names an identifier, such as `address`, `account.id`
    or `owner_address`. A key ending in `type` or `currency`, such as `walletType`, only describes
    one: its value is redacted only when it holds an identifier itself;
  - the value of a `token` query parameter, which holds a credential;
  - the `search` value of a DRep list, which tells whom the user may give their vote to;
  - any path segment, query value or fragment segment holding an account id (`js:2:bitcoin:…`,
    encoded or not), an alphanumeric run of 25 characters or more that mixes letters and digits
    (addresses, extended public keys, transaction hashes), or a URL-safe base64 run of 40
    characters or more (TON addresses).

  The origin and the other parts are kept as they are, and scrubbing a scrubbed URL changes
  nothing.
- `containsIdentifiers(url)` tells whether `scrubResourceUrl` would change the URL.
- `scrubText(text)` replaces each identifier of a free text, such as an error message or a stack,
  with `[redacted]`: the address and custom data of an account id
  (`js:2:bitcoin:[redacted]:native_segwit`), and the same alphanumeric and base64 runs as above.
  Scrubbing a scrubbed text changes nothing.
- `scrubAccountIdentifiers(text)` replaces only the account ids, the account descriptors
  (`account:2:address:ethereum:[redacted]`), both URL-encoded or not, and the base58 extended public
  keys of a free text. It keeps bare addresses, transaction hashes and signed transactions, which a
  failure is investigated with.

## Consumers

- Ledger Wallet Desktop: `resource.url` in the renderer Datadog `beforeSend`, and the main-process
  resource and error URLs in the Electron SDK `beforeSendRum`. The text of errors and logs in both
  (`scrubAccountIdentifiers`).
- Ledger Wallet Mobile: the RUM resources reported by the Datadog SDK, and the storage errors
  (`scrubText`). The text of the other errors and logs (`scrubAccountIdentifiers`).
- `@ledgerhq/live-common`: the account id in receive errors and the error context of the broadcast
  failure log (`scrubAccountIdentifiers`).
