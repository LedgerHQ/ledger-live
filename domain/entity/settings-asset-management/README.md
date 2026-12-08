# @domain/entity-settings-asset-management

> [!CAUTION]
> **Status: UNSTABLE**. New package, in active development.

The Asset management values of the settings of Ledger Wallet Desktop and Mobile: hide empty token
accounts, hide small value and zero amount token operations, the hidden tokens
(`blacklistedTokenIds`), the settings per currency ticker (`currenciesSettings`) and the memo
warning skip (`doNotAskAgainSkipMemo`). One slice, `settingsAssetManagement`.

The values stay in the saved `settings` blob under their legacy keys, which are the field names;
`settingsAssetManagementToSaved` and `settingsAssetManagementFromSaved` map them, so users keep
their choices and the previous version can still read the file.

The side effects of the token toggles (environment values, account re-sorting) stay in the apps.

Part of the Settings data move out of the apps ([LIVE-43368](https://ledgerhq.atlassian.net/browse/LIVE-43368)).
