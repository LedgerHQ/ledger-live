# @features/platform-agent-intent

> [!CAUTION]
> **Status: UNSTABLE**. New package, in active development.

Ports and types for the headless Agent Intent logic shared by Ledger Wallet Desktop and Mobile:
the App-18 member of this instance, and the enrollment, recovery and removal of agents. It holds no
UI and no app state: each app implements the ports.

## Ports

| Port                    | What the app provides                                                         |
| ----------------------- | ----------------------------------------------------------------------------- |
| `TrustchainPort`        | The Ledger Sync SDK operations over App-18: reads with the member credentials, writes signed with the device |
| `DevicePort`            | Install and open a device app, at a minimum version                           |
| `ProfilePort`           | Create and delete the BFF profile of an agent                                 |
| `EnrollmentChannelPort` | The agent's relay channel: connect, deliver the completion, reject, close     |
| `IdentityStorePort`     | Persistence of the App-18 identity                                            |

`AgentAccountAccess`, `AgentRecoveryProof` and `AgentProfileInput` mirror the agent-intent SDK
completion payloads and the BFF profile body. Replace them with the SDK types once
`@ledgerhq/agent-intent-sdk` is in the catalog.

The package depends on `@ledgerhq/ledger-key-ring-protocol` as a peer, for its types only.
