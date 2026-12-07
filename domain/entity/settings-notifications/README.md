# @domain/entity-settings-notifications

> [!CAUTION]
> **Status: UNSTABLE**. New package, in active development.

The Notifications values of the settings of Ledger Wallet Mobile: whether the system notifications
are allowed (`areNotificationsAllowed`) and the categories the user turned on
(`announcementsCategory`, `largeMoverCategory`, `transactionsAlertsCategory`, `totalMarketCap`,
`topGainersLosers`). One slice, `settingsNotifications`.

The values stay in the saved `settings` blob under their legacy key, `notifications`;
`settingsNotificationsToSaved` and `settingsNotificationsFromSaved` map them, so users keep their
choices and the previous version can still read the file.

Part of the Settings data move out of the apps ([LIVE-43369](https://ledgerhq.atlassian.net/browse/LIVE-43369)).
