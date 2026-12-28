# @features/platform-intent-agent-intent-sign

> [!CAUTION]
> **Status: UNSTABLE** — part of the Agent Intent rollout; API may change.

[Device Intent](../device-intent/README.md) that signs the exact transaction the Agent Intent BFF crafted (EVM or Solana) and submits the signature with the craft's `revision`.

## What it does

| `JobState`   | `Result`                                 | Meaning                                                    |
| ------------ | ---------------------------------------- | ---------------------------------------------------------- |
| `crafting`   | —                                        | The BFF crafts the transaction.                            |
| `signing`    | —                                        | The crafted bytes are on the device.                       |
| `submitting`   | —                                        | The signature is sent to the BFF.                          |
| `broadcasting` | —                                        | Accepted; the intent status is read until it settles.      |
| `submitted`    | `submitted { transactionId?, outcome }`  | Final, with `transactionId?`; `outcome` is `success`, `failed` or `pending`. |
| `refused`    | —                                        | Refused on the device; the job stays open and `retry` crafts and signs again. |
| `error`      | `failed { error, stage }`                | Any other failure; `stage` is `craft`, `sign` or `submit`. |

- A swap passes `prepareSwap`, which returns the craft parameters from a fresh quote. It runs before every craft, retries included, and counts in that craft's 15 s; its errors end the job as `failed` at the `craft` stage, as they were thrown.
- EVM signatures are sent as `0x` + r‖s‖v with v 27/28; Solana signatures as 64-byte lowercase hex.
- A `stale_revision` or `duplicate_event` from craft, and a `stale_revision` from submit, craft and sign once more.
- A Solana transaction signed more than 45 s after its craft is crafted and signed again before submit; if that is too slow again, the job fails without submitting.
- Every BFF request gives up after 15 s and is aborted, so the next status read sends a new request. Tearing the job down also aborts a craft, but not a submit or a status read.
- A submit that fails with a 5xx, a network error or a timeout may have reached the BFF: the intent is read again, and if it is signed, broadcast, successful or failed, the job follows it instead of failing, even when the device disconnected in the meantime.
- `broadcast_rejected` from submit ends as `submitted { outcome: "failed" }`.
- After submit, the intent status is read every second, 8 times at most.
- A device disconnection errors the observable so the executor reconnects. A job restarted while the submit is in flight, or after it answered during the disconnection, uses that answer, and one restarted after the submit goes back to reading the status; neither signs again.

## The signer is injected

Signing needs the DMK signer kits, which live in `@ledgerhq/live-common`. The host passes an `AgentIntentTransactionSigner`, e.g. `signEvmTransactionOnSession` from `@ledgerhq/live-common/intents/agentIntentSign`:

```ts
import { useAgentIntentSignOrchestration } from "@features/platform-intent-agent-intent-sign/react";

const { deviceInitializationInput, intent, onIntentJobComplete, onUserCancel } =
  useAgentIntentSignOrchestration({
    intentId,
    derivationPath: "44'/60'/0'/0/0",
    signer: { family: "evm", signTransaction: signEvmTransactionOnSession },
    platformDefinition: agentIntentSignIntentLWMDefinition,
    buildDeviceInitializationInput: () => buildDeviceInitializationInput({ appRequest: { account } }),
    onFinish,
    onInitializationFailed,
    onCancel,
  });
```

`onUserCancel` forwards its argument to `onCancel` (on LWM, the error screen the user closed, if any). Closing the executor once the submit was accepted calls `onFinish` with `submitted { outcome: "pending" }` first.

`./react` needs the app store to hold `agentIntentApi` from `@shared/api-services`.
