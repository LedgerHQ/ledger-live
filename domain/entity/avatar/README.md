# @domain/entity-avatar

> [!CAUTION]
> **Status: UNSTABLE** — In active development as part of the Avatar feature.

The avatar a user chose for their profile: the icon and the colour, as ids only. The images are served by the lw-icons CDN and never stored. The CDN lists the ids it serves in `Avatars/v1/manifest.json`.

## Exports

| Export | What it is |
| --- | --- |
| `DEFAULT_AVATAR_ICON_ID`, `DEFAULT_AVATAR_COLOR_ID` | The default avatar, also the fallback for an id the catalogue does not list |
| `AvatarCatalogueSchema`, `AvatarCatalogue` | The shape of the CDN manifest |
| `AvatarIconIdSchema`, `AvatarColorIdSchema` | The branded icon and colour ids, so one cannot stand for the other |
| `AvatarState`, `ResolvedAvatar` | The raw ids as stored and synced, and the same ids narrowed to the ones a catalogue knows |
| `resolveAvatar`, `selectResolvedAvatar` | `resolveAvatar` falls back to the default for an id the fetched catalogue does not list, and keeps the stored ids while no catalogue is known. `selectResolvedAvatar` has no catalogue |
| `avatarSyncModule` | The Ledger Sync module, registered as `avatar` in `@ledgerhq/live-wallet` |
| `avatarSlice`, `setAvatar`, `selectAvatar` | The store, mounted at `avatar` |

## Rules

- The raw state keeps an id written by a newer app version untouched, so two app versions never overwrite each other's choice. Only display goes through `resolveAvatar`.
- Which ids exist is the manifest of the CDN, read by `@domain/api-avatar`. The order the picker shows them in and the image urls belong to `@features/platform-avatar`.
