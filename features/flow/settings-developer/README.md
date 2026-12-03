# @features/flow-settings-developer

> [!CAUTION]
> **Status: UNSTABLE**. New package, in active development.

The Developer section of the new Settings of Ledger Wallet mobile and desktop (Settings 4.0), shown
behind the `newSettings` feature flag. Both apps share the same rows, rules and wording; only the
rendering differs. The legacy Settings stay in the apps, untouched, until the flag reaches 100%.

Part of the [Settings 4.0 epic](https://ledgerhq.atlassian.net/browse/LIVE-41813), built on the
shell package `@features/flow-settings`. The rows follow option 1 of the
[Developer settings clean-up FigJam](https://www.figma.com/board/oxL5Dm3G51iLxHMlIuc1bf/Developer-settings-clean-up?node-id=0-1).

## Rows

Each row has one id, one title and one description, written once in `copy/` for both apps.

| Row id                    | Title                         | Action                                                               |
| ------------------------- | ----------------------------- | -------------------------------------------------------------------- |
| `developerMode`           | Developer mode                | toggle                                                               |
| `allowDebugApps`          | Allow debug apps              | toggle                                                               |
| `allowExperimentalApps`   | Allow experimental apps       | toggle                                                               |
| `mockAppUpdate`           | Mock app update               | toggle                                                               |
| `catalogProvider`         | Set the catalog apps provider | Production / Custom segments; on Custom, a URL field with Apply      |
| `enablePlatformDevTools`  | Enable platform dev tools     | toggle, shown when the app gives its value (desktop)                 |
| `addLocalApp`             | Add a local app               | Browse and Create buttons (desktop), or opens a screen (mobile)      |
| `localApp-<id>`           | name of the local app         | Open, and a menu with Export and Delete; one row per local app       |
| `calReference`            | Custom CAL reference          | opens a screen, shown when the app has one (mobile)                  |
| `exchangeDevMode`         | Exchange dev mode             | toggle                                                               |
| `exchangeProviderInfo`    | Exchange provider info        | text input with an Apply button, shown while Exchange dev mode is on |
| `exchangeTestPartnerMode` | Exchange in Test Partner Mode | toggle                                                               |

`mockAppUpdate` carries `settingId: "mockAppUpdate"` and `catalogProvider` carries
`settingId: "myLedgerProvider"`, so the app can hide them (for example on Apollo) through
`HiddenSettingsProvider`.

The catalog provider field checks each typed URL through `port.checkCatalogProvider` and says under
the field whether the URL serves apps; Apply stays disabled until it does. A check that answers after
a newer one is ignored.

The provider info row uses the `textInput` trailing of the shell: Apply is disabled while the field is
empty or already applied, and switching Exchange dev mode clears the field. The app registers the
info through `port.applyExchangeProviderInfo`.

The local apps come in two shapes, picked by the port:

- `LocalAppsListPort` (desktop): the rows list `values.localApps`. Browse and Create call
  `port.importLocalApps` and `port.createLocalApp`; `openLocalApp`, `exportLocalApp` and
  `removeLocalApp` take the app id. The app picks the file, opens the form, navigates and saves the
  manifest.
- `LocalAppsScreenPort` (mobile): one `addLocalApp` row that calls `port.openLocalApps`, which opens
  the local apps screen of the app.

`port.openCalReference`, when given, adds the `calReference` row.

## The port

The app provides a `SettingsDeveloperPort`: the `values` the section reads and a `setValue(update)`
that changes one of them. Where a value lives (redux, env) stays in the app, so a value can move
without the section changing. `developerModeReadOnly` tells the section that the app forces
`developerMode`, which disables its toggle.

## Exports

| Export                    | Purpose                                      |
| ------------------------- | -------------------------------------------- |
| `SettingsDeveloper`       | The section, to render in the Settings page  |
| `SettingsDeveloperPort`   | The port type the app implements             |
| `SettingsDeveloperUpdate` | The settings the section can change          |

## Adding a row

1. Add its value to `SettingsDeveloperValues` and its id to `SettingsDeveloperRowId`.
2. Add its title and description to `copy/useSettingsDeveloperLabels.ts` and to the English catalog
   of each app.
3. Add the row in `useSettingsDeveloperViewModel.ts` with a `testID`.
4. Handle its key in the `setValue` of each app port.

## Consumers

- Ledger Wallet Desktop: `src/mvvm/features/Settings/sections/developer.tsx`.
- Ledger Wallet Mobile: `src/mvvm/features/Settings/sections/developer/`.
