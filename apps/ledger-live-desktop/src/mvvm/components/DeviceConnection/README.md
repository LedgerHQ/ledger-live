# DeviceConnection

Put here the Desktop device connection UI that several connection flows share, such as the discovery, connection and unknown error states.

The base components are presentational: they get a UI state from the shared connection logic and send no analytics. Their `Tracked*` wrappers add the Connect Device pages and button events, for the flows that send them.

The mobile counterpart is [`apps/ledger-live-mobile/src/mvvm/components/DeviceConnection/`](../../../../../ledger-live-mobile/src/mvvm/components/DeviceConnection/).
