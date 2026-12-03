# @shared/system-bars

> [!NOTE]
> **Status: STABLE** — Production-ready; API is considered stable.

Themes the Android system navigation bar (the bar with the back and home buttons) from React Native.
It wraps [`expo-navigation-bar`](https://docs.expo.dev/versions/latest/sdk/navigation-bar/), so
apps never import the library.

On iOS every call does nothing: iOS has no navigation bar.

## Exports

| Export                    | Description                                                         |
| ------------------------- | ------------------------------------------------------------------- |
| `applyNavigationBarTheme` | `({ isDark }) => void` — picks readable button colors for the theme |
| `NavigationBarTheme`      | Type of the argument above                                          |

## Usage

```ts
import { applyNavigationBarTheme } from "@shared/system-bars";

applyNavigationBarTheme({ isDark });
```

The native call is fire-and-forget: `expo-navigation-bar` does not return its Promise, so a native
failure cannot be caught here.

## Edge-to-edge

Ledger Wallet Mobile is edge-to-edge on every Android version (`edgeToEdgeEnabled=true` in
`android/gradle.properties`), so nothing paints the bar background. React Native's edge-to-edge
sets the button colors from the OS theme; this package sets them from the in-app theme instead.

- Android 10+: the bar is transparent and the app canvas shows behind it; in 3-button mode Android
  adds its own contrast scrim.
- Android 8–9: the bar gets a translucent scrim that `setStyle` matches to the button color.
- Android 7.1: the button color cannot change, so React Native's dark scrim and light buttons stay.

When a new Activity starts while JS is still running (a recreation, or a relaunch after Back),
React Native resets the buttons (and, on Android 8–9, the scrim) from the OS theme and
`expo-navigation-bar` skips a style it already set, so the app's `MainActivity` reapplies the last
button style and, on Android 8–9, its scrim itself.

## Testing

The app lists `expo-navigation-bar` itself so autolinking finds the native module. Tests that
render code calling this package should `jest.mock("@shared/system-bars")`.
