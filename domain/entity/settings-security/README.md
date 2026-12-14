# @domain/entity-settings-security

> [!CAUTION]
> **Status: UNSTABLE**. New package, in active development.

The Security values of the settings of Ledger Wallet Desktop and Mobile: hide balance
(`hideBalance`), MEV protection (`mevProtection`) and the auto-lock timeout (`autoLockTimeout`,
desktop only). One slice, `settingsSecurity`.

The values stay in the saved `settings` blob under their legacy keys (`discreetMode`,
`mevProtection`, `autoLockTimeout`); `settingsSecurityToSaved` and `settingsSecurityFromSaved`
map them, so users keep their choices and the previous version can still read the file.

App lock and password are not here: they have their own package.

Part of the Settings data move out of the apps ([LIVE-42219](https://ledgerhq.atlassian.net/browse/LIVE-42219)).
