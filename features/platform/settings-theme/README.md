# @features/platform-settings-theme

> [!CAUTION]
> **Status: UNSTABLE**. New package, in active development.

The Theme values of the settings of Ledger Wallet Desktop and Mobile: the theme the user picked
(`theme`: `system`, `light` or `dark`, `dark` by default) and the theme of the operating system
(`osTheme`, known on mobile). One slice, `settingsTheme`.

The value stays in the saved `settings` blob under its legacy key, `theme`, in the format of each
app: desktop saves the system theme as `null`, mobile saves `system`. `settingsThemeToSaved` and
`settingsThemeFromSaved` map them, so users keep their choice and the previous version can still
read the file. The desktop main process reads `theme` from that file to open the window with the
right colors, so the key must stay.

Part of the Settings data move out of the apps ([LIVE-43589](https://ledgerhq.atlassian.net/browse/LIVE-43589)).
