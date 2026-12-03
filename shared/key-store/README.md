# @shared/key-store

> [!CAUTION]
> **Status: UNSTABLE**. New package: the handle shape and the algorithm list may change with the
> key provider of Ledger Key Ring Protocol v2.

Holds keys behind handles. A caller keeps a handle and asks the store to use the key; no method
returns private key bytes, so an implementation can keep them in secure hardware. The default
implementation of the key ring is not secure: it keeps the key where v1 always did. This package is
the switch point to a secure one.

- `KeyHandle`: a key named by its alias in its store (`keyAlias`).
- `KeyStore`: what every store does whatever its keys are for: `deleteKey`.
- `Signer`: the signing capability. `SigningKeyHandle` adds the `signingAlgorithm` to the handle;
  `findSigningKey`, `generateSigningKey`, `getPublicKey`, `sign`.
- `EncryptionKey`: the key of one encrypted data stream, `id` (key tree) and `path` (stream) with
  `encrypt` and `decrypt`; whoever implements them holds the key. Cloud Sync takes one, and a key
  ring stream is one. A secret handle of the store could back `encrypt` and `decrypt` later.
- A consumer asks for the capabilities it uses, composed: `KeyStore & Signer`. A new capability
  comes as its own interface when a consumer needs it.
- `@shared/key-store/testing`: `describeKeyStoreContract(name, setup)`, the contract every
  implementation runs, and `createInMemoryKeyStore()`, a store for tests in Node (`ecdsa-p256`
  keys, Web Crypto, private keys not extractable).

Consumers: `@features/platform-key-ring`, whose v1 key store keeps the member key in the key ring
slice and passes the contract, and whose streams are `EncryptionKey`s; `@shared/cloud-sync`, which
takes an `EncryptionKey` for each call.
