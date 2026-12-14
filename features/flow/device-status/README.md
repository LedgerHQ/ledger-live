# @features/flow-device-status

> [!CAUTION]
> **Status: UNSTABLE**. New package, in active development.

The permanent device status of Ledger Wallet Mobile: the avatar of the active device in the top bar,
and the status sheet it opens to see the verdict, switch the active device or connect another one.
[PRD](https://ledgerhq.atlassian.net/wiki/spaces/WXP/pages/7715946553) ·
[UI spec](https://ledgerhq.atlassian.net/wiki/spaces/WXP/pages/7795802249).

## Exports

- `DeviceStatus`: renders the avatar and the sheet. The app gives it the active device, the device
  rows and the connecting step, and gets back the user's choices. The package connects nothing
  itself: the app owns the DMK sessions and the device list.

Native only for now: Ledger Wallet Desktop gets a web view with Bluetooth on LWD (PRD D8).
