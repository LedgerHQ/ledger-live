# @features/platform-widgets

> [!CAUTION]
> **Status: UNSTABLE**. New package, in active development.

Home screen widgets for Ledger Wallet Mobile, on iOS and Android: **Market** (one asset, or the top three or six by market cap), **Balance**, and on Android **Quick actions** (Transfer, Swap, Buy). The package holds the native widgets and the React Native hooks that feed them.

## Layout

| Folder | Contents |
| --- | --- |
| `src/` | Hooks the app calls: `useMarketWidgetSettingsSync`, `useBalanceWidgetSync`, `useWidgetInstallTracking`. The app passes its state in (currency, locale, Hide balance, portfolio, sync phase), so the package reads no app store. |
| `ios/Core/` | Plain Swift shared by every widget: App Group settings, links, sizes, amount formatting, install diff. `Core/UI/` holds the SwiftUI palette and sparkline. |
| `ios/Market/`, `ios/Balance/` | `Data/`: plain Swift, unit tested. `UI/`: the SwiftUI widgets. |
| `ios/Bridge/` | The React Native module `WidgetsModule`, shipped to the app by `FeaturesPlatformWidgets.podspec`. |
| `ios/Resources/` | The widget extension's asset catalog. |
| `android/` | An Android library: widget providers in `core`, `market`, `balance` and `quickactions`, their layouts and drawables, the `WidgetsModule` and its `WidgetsPackage`. Its manifest declares the widgets and is merged into the app. |

React Native autolinking adds the podspec to the app target and the Android library to the app. The iOS widget extension cannot use React Native, so it compiles `ios/Core`, `ios/Market` and `ios/Balance` from the app's Xcode project instead of the pod.

## Usage

```tsx
useMarketWidgetSettingsSync({ currency, locale });
useBalanceWidgetSync({ portfolio, syncPhase, triggerRefresh, currency, locale, hideBalance });
useWidgetInstallTracking();
```

The `widgets` feature flag gates the data: `market` and `balance` params turn each widget off. With the flag off, a placed widget shows a neutral message: neither platform lets the app remove it.

## Android

On Android, enable the same flag, then long-press the home screen, open **Widgets** and pick **Market Asset**, **Market Rankings** or **Balance** under Ledger Wallet. The widgets use `RemoteViews`, no Compose. The app keeps their settings in the `ledger_widgets` shared preferences. Market widgets fetch their own data when Android asks for an update (every 30 minutes at most, within the 10-second limit of a broadcast receiver) or when the wallet changes the currency. Placing **Market Asset** opens a picker with the top 50 assets; it can be reconfigured later on Android 12 and above. Resize **Market Rankings** to four rows high for six assets, and **Balance** to four cells wide for the chart.

## Balance

Add **Balance** from the widget gallery in the small or medium size. The widget never computes the balance: after each sync, the wallet sends the total, the 1-day change, the 24 hourly chart points, the currency, the locale, the Hide balance setting and the sync time, and the widget shows them with that time. A sync that fails on some accounts can still change the balance, so the wallet sends it then too; if nothing changed, the widget keeps the previous time. The refresh button opens the wallet, which syncs again and updates the widget. The eye button hides or shows the amount on the widget only, until Hide balance changes in the app. A zero balance shows the Deposit button. The `balance` param of the `widgets` flag turns it off.

## Analytics

The widgets never send analytics themselves, so every event carries the same Segment user as the rest of the app and follows the same tracking consent. The app sends them:

| Event | When | Properties |
| --- | --- | --- |
| `deeplink_clicked` | The user taps a widget, one of its rows or buttons | `deeplinkSource: "widget"`, `deeplinkCampaign: "market"` or `"balance"`, `widget`, `size`, `asset` (Market asset taps), `action` (Balance: `open`, `refresh`, `deposit`) |
| `widget_added` | The app opens or returns to the foreground and finds a new widget | `widget`, `size` |
| `widget_removed` | The app opens or returns to the foreground and a widget is gone | `widget`, `size` |

`widget` is `market`, `balance` or `wallet` (Quick actions). `size` is `small`, `large` or `xlarge`, matching the product spec: the iPhone medium widget is `large`, and the iPhone large and iPad extra-large widgets are `xlarge`. On both platforms, install and removal events arrive the next time the app is active, not at the moment the user adds or removes the widget. WidgetKit also lists widgets with identical settings once, so adding or removing a second widget of the same size and asset is not reported.

Widget links must keep `ajs_prop_source=widget`. Without it the app treats the link as internal and skips the password lock while it opens.

## Tests

| Command | What it covers |
| --- | --- |
| `pnpm test` | The hooks (Jest). |
| `pnpm test:ios` | The Swift package on an iOS simulator: the data layer, and each widget rendered in every state and size. Set `IOS_SIMULATOR_ID` to pick a simulator. |
| `pnpm test:android` | The Android library with Robolectric: each widget's `RemoteViews` built for every state and inflated like a launcher does, so a view class widgets may not use fails the test. Runs through the app's Gradle project. |

CI: `.github/workflows/test-widgets-native-reusable.yml` runs `test:android` and `test:ios`. Until it is on develop, start it by hand from the Actions tab. Then call it from `build-and-test-pr.yml` when `features/platform/widgets` is affected.

The e2e specs `e2e/mobile-v2/specs/balanceWidget.spec.ts` and `marketAssetWidget.spec.ts` add a widget from the home screen on both platforms.
