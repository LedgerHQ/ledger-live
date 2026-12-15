# @features/platform-settings-language

> [!CAUTION]
> **Status: UNSTABLE**. New package, in active development.

The Language and Region values of the settings of Ledger Wallet Desktop and Mobile: the language
(`language`) and the locale (`locale`) the user picked, the deprecated `region` that desktop still
reads from old saved files, and on mobile whether the user picked the language
(`languageIsSetByUser`). One slice, `settingsLanguage`.

The state of the package starts at `null`. Each app starts it with the language and locale of the
system, exactly as before the values moved, so a first launch saves them; the selectors of each app
still fall back on the system when a value is missing. The package never reads the system.

The values stay in the saved `settings` blob under their legacy keys. `settingsLanguageToSaved`
and `settingsLanguageFromSaved` map them per app, so users keep their choice and the previous
version can still read the file.

Part of the Settings data move out of the apps ([LIVE-43599](https://ledgerhq.atlassian.net/browse/LIVE-43599)).
