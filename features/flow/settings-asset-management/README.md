# @features/flow-settings-asset-management

> [!CAUTION]
> **Status: UNSTABLE**. New package, in active development.

The Asset management section of the new Settings of Ledger Wallet mobile and desktop (Settings 4.0),
shown behind the `newSettings` feature flag: hide empty token accounts, hide token transactions
worth 0, hidden tokens and crypto assets settings. The legacy Settings stay in the apps, untouched,
until the flag reaches 100%.

Part of the [Settings 4.0 epic](https://ledgerhq.atlassian.net/browse/LIVE-41813), built on the
shell package `@features/flow-settings`. The section itself comes with
[LIVE-41836](https://ledgerhq.atlassian.net/browse/LIVE-41836).

## Tracking

Mobile and desktop follow the Settings tracking plan: the `Settings` / `Asset Management` page,
and, with `page: "Page Settings Asset Management"`, `toggle_clicked` with `toggle` set to
`hide empty token accounts` or `hide zero value token transactions`, `button_clicked` with
`button: "manage hidden tokens"`, and `setting_changed` with `setting` set to
`number of confirmations` or `unit` for the crypto assets settings.

## Asset settings

The row `cryptoAssets` is titled "Asset settings" and described as "Manage units and number of
network confirmations.". It shows only when the app gives the optional `cryptoAssets` part of the
port, with accounts. Picking it opens the list of the user's assets: a dialog on desktop, a pushed
screen on mobile. Picking an asset opens its settings (number of confirmations, unit, Confirm) in
the same dialog on desktop, in a bottom sheet on mobile. Confirm is disabled while the number of
confirmations is out of the limits given by the app.

## Consumers

Ledger Wallet Desktop and Ledger Wallet Mobile.
