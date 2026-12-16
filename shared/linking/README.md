# @shared/linking

> [!CAUTION]
> **Status: UNSTABLE** — New package; API may change as features adopt it.

Cross-platform external link opening with URL safety validation, localization, and optional tracking.

## Problem

Both apps (LLD/LLM) duplicate the same concerns when opening external links:

- URL safety validation (`isUrlSafe`)
- URL localization (`useLocalizedUrl`)
- Analytics tracking (`track("OpenURL", ...)`)
- Platform-specific open call (Electron `shell.openExternal` / RN `Linking.openURL`)

This package abstracts those into a single provider that each app wires once.

## Usage

### App setup (wire once at root)

```tsx
// apps/ledger-live-desktop
import { LinkingProvider } from "@shared/linking";
import { shell } from "electron";
import { track } from "@shared/analytics";

<LinkingProvider
  config={{
    openExternal: (url) => shell.openExternal(url),
    onLinkOpened: (url) => track("OpenURL", { url }),
    localization: {
      currentLanguage: language,
      defaultLanguage: "en",
      languages: { en: "", fr: "fr", es: "es" },
    },
  }}
>
  <App />
</LinkingProvider>
```

### Feature usage

```tsx
import { useOpenLink, useLocalizedUrl } from "@shared/linking";

function MyComponent() {
  const openLink = useOpenLink();
  const supportUrl = useLocalizedUrl(FEATURE_URLS.support);

  return <Link onPress={() => openLink(supportUrl)}>Help</Link>;
}
```

### Sensitive links

Pass `{ sensitive: true }` when the URL carries user data (an address, an id). The platform still opens the full URL, but `onLinkOpened` only receives its origin, so analytics never see the data:

```tsx
openLink(explorerUrl, { sensitive: true });
```

### In-app browser

Pass `{ inApp: true }` to open a link in an in-app browser when the app configures `openInApp`. Without it, or when `openInApp` is missing (Desktop), the link opens through `openExternal`. `assertSafeUrl` and `onLinkOpened` run either way. Mobile wires `openInApp` with `openInAppBrowser` from `@shared/linking/native`, which owns `expo-web-browser`.

```tsx
openLink(articleUrl, { inApp: true });
openLink(articleUrl, { inApp: { enableBarCollapsing: true } });
```

`inApp` also takes `InAppBrowserOptions`, the options of the in-app browser (for example `enableBarCollapsing`, `showTitle`, `enableDefaultShareMenuItem`, `toolbarColor`, `dismissButtonStyle`), forwarded to `openInApp`. The type belongs to this package: `openInAppBrowser` adapts it to `expo-web-browser`, so callers and Desktop never see the library types. A platform ignores the options it does not support. `createTask: false` is the default, so the Android browser stays inside the app task; pass `createTask: true` to change it. An option that Expo adds later needs a line in `InAppBrowserOptions` first.

### Feature-colocated URLs

Each feature owns its URLs:

```ts
// features/flow/<feature>/src/urls.ts
export const FEATURE_URLS = {
  support: "https://support.ledger.com/article/...",
} as const satisfies Record<string, `https://${string}`>;
```

## Exports

| Export            | Description                                                  |
| ----------------- | ------------------------------------------------------------ |
| `LinkingProvider`  | React context provider — wire once per app                    |
| `useOpenLink`      | Hook returning a fire-and-forget function that validates, tracks, and opens a URL |
| `useLocalizedUrl`  | Hook returning a localized version of a URL                   |
| `useUrlLocalizer`  | Hook returning a function that localizes the URLs it is given |
| `assertSafeUrl`    | Throws if a URL uses a disallowed protocol (https/mailto only) |
| `isSafeUrl`        | Whether `assertSafeUrl` accepts a URL, without throwing       |
| `localizeUrl`      | Pure function to localize Ledger URLs by language             |
| `LinkingConfig`    | Config type for the provider                                  |
| `LocalizationConfig` | Localization subset of the config                          |
| `OpenExternal`     | Type for the platform-specific open function                  |
| `OpenLinkOptions`  | Options of `openLink`: `sensitive`, `inApp`                   |
| `InAppBrowserOptions` | Options of the in-app browser, adapted to Expo on mobile  |
| `openInAppBrowser` | Mobile only, from `@shared/linking/native`: opens a URL in the in-app browser |
