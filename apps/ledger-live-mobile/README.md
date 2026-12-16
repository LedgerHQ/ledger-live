# Ledger Wallet Mobile

Ledger Wallet Mobile (LWM) is the React Native app for Ledger hardware wallets on iOS and Android. Users can manage crypto assets, connect to devices over Bluetooth or USB, install apps on Ledger devices, update firmware, verify public addresses, and sign transactions.

- iOS: [App Store](https://apps.apple.com/fr/app/ledger-live-web3-wallet/id1361671700)
- Android: [Google Play](https://play.google.com/store/apps/details?id=com.ledger.live)

## Architecture

The app is built with React Native, React, Redux, and RxJS. It uses shared Ledger Wallet logic to communicate with devices, synchronize accounts, and prepare transactions.

### Code is shared with Desktop

| Package or directory               | Purpose                                 |
| ---------------------------------- | --------------------------------------- |
| `libs/**`                          | Legacy shared code                      |
| `domain`, `features`, and `shared` | New locations for shared business logic |

Product events are documented in [docs/analytics.md](docs/analytics.md).

## Prerequisites

Run the repo root setup first:

```bash
mise install
pnpm i
```

Then install the native platform tooling you need:

| Platform | Requirements                                                                                                                                                                          |
| -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| iOS      | [Xcode](https://developer.apple.com/xcode/), [Ruby](https://www.ruby-lang.org/en/downloads/releases/) 3+, [Bundler](https://bundler.io/), [CocoaPods](https://cocoapods.org/)         |
| Android  | [Android Studio](https://developer.android.com/studio), [JDK 17](https://www.oracle.com/uk/java/technologies/downloads/#java17), Android SDK/NDK versions from `android/build.gradle` |

## Development

Start the bundler with one of these:

```bash
pnpm dev:llm:android    # bundle just for Android
pnpm dev:llm:ios        # bundle just for iOS
pnpm dev:llm            # one dev server for both
```

In a second terminal launch the native app(s):

```bash
pnpm mobile ios
pnpm mobile android
```

## Builds

For local builds:

```bash
pnpm build:llm:ios           # Build local iOS release
pnpm build:llm:android       # Build local Android release
```

For resetting data and updating native dependencies:

```bash
pnpm mobile pod              # iOS: run before first build and after changing native deps
pnpm mobile android:clean    # Android: clean storage like a fresh app install
```

## Home screen widgets

On iOS 17 or later, enable `widgets` in Settings → Debug → Feature flags, then add **Market Asset** or **Market Rankings** from the Home Screen widget gallery. Use **Edit Widget** to select the asset for the small widget. Select the medium size for three assets, or the large size (including extra large on iPad) for six. The flag controls widget data after the wallet opens and syncs it; iOS can still list the widgets in the gallery while the flag is off.

### Android widgets

On Android, enable the same flag, then long-press the home screen, open **Widgets** and pick **Market Asset**, **Market Rankings** or **Balance** under Ledger Wallet. The code is in `android/app/src/main/java/com/ledger/live/widgets/`. The widgets use `RemoteViews`, no Compose. The app keeps their settings in the `ledger_widgets` shared preferences. Market widgets fetch their own data when Android asks for an update (every 30 minutes at most, within the 10-second limit of a broadcast receiver) or when the wallet changes the currency. Placing **Market Asset** opens a picker with the top 50 assets; it can be reconfigured later on Android 12 and above. Resize **Market Rankings** to four rows high for six assets, and **Balance** to four cells wide for the chart.

### Balance widget

Add **Balance** from the widget gallery in the small or medium size. The widget never computes the balance: after each sync, the wallet sends the total, the 1-day change, the 24 hourly chart points, the currency, the locale, the Hide balance setting and the sync time, and the widget shows them with that time. A sync that fails on some accounts can still change the balance, so the wallet sends it then too; if nothing changed, the widget keeps the previous time. The refresh button opens the wallet, which syncs again and updates the widget. The eye button hides or shows the amount on the widget only, until Hide balance changes in the app. A zero balance shows the Deposit button. The `balance` param of the `widgets` flag turns it off.

### Widget analytics

The widgets never send analytics themselves, so every event carries the same Segment user as the rest of the app and follows the same tracking consent. The app sends them:

| Event | When | Properties |
| --- | --- | --- |
| `deeplink_clicked` | The user taps a widget, one of its rows or buttons | `deeplinkSource: "widget"`, `deeplinkCampaign: "market"` or `"balance"`, `widget`, `size`, `asset` (Market asset taps), `action` (Balance: `open`, `refresh`, `deposit`) |
| `widget_added` | The app opens or returns to the foreground and finds a new widget | `widget`, `size` |
| `widget_removed` | The app opens or returns to the foreground and a widget is gone | `widget`, `size` |

`widget` is `market` or `balance`. `size` is `small`, `large` or `xlarge`, matching the product spec: the iPhone medium widget is `large`, and the iPhone large and iPad extra-large widgets are `xlarge`. On both platforms, install and removal events arrive the next time the app is active, not at the moment the user adds or removes the widget. WidgetKit also lists widgets with identical settings once, so adding or removing a second widget of the same size and asset is not reported.

Widget links must keep `ajs_prop_source=widget`. Without it the app treats the link as internal and skips the password lock while it opens.

For local Simulator testing, build and run with the `ledgerlivemobile` Xcode scheme and leave code signing enabled. Building with `CODE_SIGNING_ALLOWED=NO` can still install the widget, but the app and widget cannot share settings. If **Open Ledger Wallet to set up Market** persists after the app launches, rebuild and reinstall with signing enabled and make sure Metro is running for Debug builds.

Physical-device builds require an App Group named `group.<app bundle identifier>.widgets` and a `<app bundle identifier>.MarketWidgets` App ID. Both the app and extension profiles must include the group. Configure them in Apple Developer before refreshing the Fastlane Match profiles.

Run native widget data tests with `xcrun swift test --package-path apps/ledger-live-mobile/ios/MarketWidgets` from the repository root.

## Testing

Within LWD, use the following commands for TDD and validatiion checks:

```bash
pnpm nx run live-mobile:lint            # lint (with "lint:fix" to fix)
pnpm nx run live-mobile:lint:i18n       # localization lint
pnpm nx run live-mobile:format:check    # code formatting (with "format" to format)
pnpm nx run live-mobile:typecheck       # typecheck
pnpm nx run live-mobile:test:jest       # unit tests
```

### E2E Testing

See [`e2e/mobile/README.md`](../../e2e/mobile/README.md) for End-to-End testing details.

## Environment variables

Environment variables are defined in `envDefinitions` within [libs/env/src/env.ts](../../libs/env/src/env.ts).

To force a particular value, passed it in from the CLI when starting the app,

e.g.

```bash
ANALYTICS_CONSOLE=TRUE pnpm dev:llm
```

That flag shows the analytics debug overlay. What the app still owns is in [docs/analytics.md](docs/analytics.md).

## Translations and localisation

Translations are handled internally at Ledger. If a translation string is broken, report it to [Ledger support](https://support.ledger.com/) rather than editing localized content directly.

Use `pnpm mobile sync-locales` when adding a new supported language.
