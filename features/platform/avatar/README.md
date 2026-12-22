# @features/platform-avatar

> [!CAUTION]
> **Status: UNSTABLE**. New package, in active development.

The avatar of the user as every app and flow shows it: the icons and colours the CDN offers, its urls, and the url of the avatar the user chose.

## Exports

| Export | What it is |
| --- | --- |
| `useAvatarCatalogue` | The icons and colours the CDN serves, read from its manifest (`@domain/api-avatar`), with the default ones first. It is `loading`, `error` (with a `retry`) or `ready`. The manifest is read only while `isEnabled` is true: a disabled hook sends no request and stays `loading`. Once read, the RTK cache serves it for an hour after its last use |
| `LW_ICONS_CDN_URL`, `getAvatarUrl`, `getAvatarIconThumbnailUrl`, `getAvatarColorSwatchUrl` | The lw-icons CDN base url, which the apps hand to `lwIconsService`, and the image urls built on it |
| `useMyAvatarUrl` | The url of the avatar to show: the chosen one when the `avatar` flag is on, the default one otherwise. It keeps the stored ids as they are and never reads the catalogue, so a screen showing the avatar costs no request |
| `MyAvatar` | The one avatar view, web and native, for the top bar, the profile and `ContactAvatar` when it shows Me |
| `createAvatarTestStore`, `CHOSEN_AVATAR_TEST_URL`, `DEFAULT_AVATAR_TEST_URL` | From `@features/platform-avatar/testing`: a store holding the `featureFlags` and `avatar` state `useMyAvatarUrl` reads, with the `avatar` flag on or off, next to the reducers and state of the host test, and the two urls it gives |

A view never calls `useMyAvatarUrl`: its view model does, and passes the url down as a prop (`meAvatarUrl` on `ContactAvatar`).
