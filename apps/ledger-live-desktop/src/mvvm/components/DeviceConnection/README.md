# DeviceConnection

Put here the Desktop device connection UI that several connection flows share, such as the discovery, connection and unknown error states.

Keep these components presentational: they get a UI state from the shared connection logic and send no analytics. A flow that tracks its screens wraps them.

The mobile counterpart is [`apps/ledger-live-mobile/src/mvvm/components/DeviceConnection/`](../../../../../ledger-live-mobile/src/mvvm/components/DeviceConnection/).
