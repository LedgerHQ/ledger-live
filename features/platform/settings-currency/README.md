# @features/platform-settings-currency

> [!CAUTION]
> **Status: UNSTABLE**. New package, in active development.

The Currency value of the settings of Ledger Wallet Desktop and Mobile: the counter value (`counterValue`)
the user picked, a fiat ticker such as `USD` or a crypto id such as `bitcoin`. One slice,
`settingsCurrency`.

The state starts at `USD`, the default of both apps. The package never reads the system.

The value stays in the saved `settings` blob under its legacy key `counterValue`.
`settingsCurrencyToSaved` and `settingsCurrencyFromSaved` map it, so users keep their choice and the
previous version can still read the file.

Part of the Settings data move out of the apps ([LIVE-42221](https://ledgerhq.atlassian.net/browse/LIVE-42221)).
