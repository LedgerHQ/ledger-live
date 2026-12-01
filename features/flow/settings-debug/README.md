# @features/flow-settings-debug

> [!CAUTION]
> **Status: UNSTABLE**. New package, in active development.

The Debug section of the new Settings of Ledger Wallet mobile and desktop (Settings 4.0), shown
behind the `newSettings` feature flag. Both apps share the same rows and wording; only the
rendering differs. The legacy Settings stay in the apps, untouched, until the flag reaches 100%.

Built on the shell package `@features/flow-settings`, part of the
[Settings 4.0 epic](https://ledgerhq.atlassian.net/browse/LIVE-41813).

## Rows

| Row                     | What it does                                                                                 |
| ----------------------- | -------------------------------------------------------------------------------------------- |
| User ID                 | Shows the user id; selecting the row copies it, and shows "Copied" for 2 s                   |
| Allow Analytics Console | Toggles the analytics console overlay (env `ANALYTICS_CONSOLE`)                              |
| Theme Toggle            | Toggles the floating overlay that switches themes quickly (env `DEBUG_THEME`)                |
| Load app.json           | Desktop only. Imports accounts and settings from an `app.json` file picked by the user       |

The other developer tools move here later.

## Port

The app provides a `SettingsDebugPort`:

- `values.userId`, the `UserId` from `@domain/entity-client-identity`. The app passes it as is, so
  it stays redacted until the section shows or copies it. Only `useSettingsDebugViewModel.ts`
  exports the raw value, through the method allowed for it in
  `domain/entity/client-identity/export-rules.json`.
- `values.analyticsConsole` and `values.themeToggle`, booleans read by the two toggle rows.
- `setValue({ key, value })` is called when a toggle changes. `key` is `"analyticsConsole"` or
  `"themeToggle"`. The app stores the change: the section does not touch the env itself.

## Exports

| Export                | Purpose                                 |
| --------------------- | --------------------------------------- |
| `SettingsDebug`       | The section: `port` and `testID`        |
| `SettingsDebugPort`   | What the app provides (type)            |
| `SettingsDebugUpdate` | The changes the section can send (type) |

## Desktop only: `@features/flow-settings-debug/web`

`AppJsonImporter` is the "Load app.json" row, in a section of its own below the Debug section. It is
not part of `SettingsDebug`, so mobile has no such capability. Props: `importAppJson(content)`, which
takes the text of the file, resolves with `{ importedCount, failedCount }` and rejects with an Error
whose message the row shows. The app owns the parsing and the store updates.

## Consumers

- Ledger Wallet Desktop, in `apps/ledger-live-desktop/src/mvvm/features/Settings/sections/debug.tsx`,
  in the Debug tab shown in developer mode.
- Ledger Wallet Mobile, in `apps/ledger-live-mobile/src/mvvm/features/Settings/sections/debug/`,
  opened from the Debug row of the Settings home.
