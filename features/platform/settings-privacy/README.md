# @features/platform-settings-privacy

> [!CAUTION]
> **Status: UNSTABLE**. New package, in active development.

The Privacy values of the settings of Ledger Wallet Desktop and Mobile: App performance
(`analytics`), Personalized experience (`personalizedRecommendations`), Bug reports (`bugReports`)
and the analytics consent state they depend on (`consent`). One slice, `settingsPrivacy`.

The values stay in the saved `settings` blob under their legacy keys, which differ per app
(`shareAnalytics` on desktop, `analyticsEnabled` on mobile, and so on).
`settingsPrivacyToSaved` and `settingsPrivacyFromSaved` map them, so users keep their choices and
the previous version can still read the file. Desktop also saves the consent date and version under
`lastAnalyticsConsentDate` and `privacyPolicyVersion`, as before.

"Is tracking on" also depends on the `analyticsOptIn` feature flag and the consent decision, which
live in `@features/flow-analytics-consent`.

Part of the Settings data move out of the apps ([LIVE-42220](https://ledgerhq.atlassian.net/browse/LIVE-42220)).
