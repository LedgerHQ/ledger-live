# @domain/entity-avatar

> [!CAUTION]
> **Status: UNSTABLE** — In active development as part of the Avatar feature.

The avatar a user chose for their profile: the icon and the colour, as ids only. The images are served by the lw-icons CDN and never stored.

## Exports

| Export | What it is |
| --- | --- |
| `AVATAR_ICON_IDS`, `AVATAR_COLOR_IDS` | Every id the CDN serves |
| `AvatarState`, `ResolvedAvatar` | The raw ids as stored and synced, and the same ids narrowed to known ones |
| `resolveAvatar`, `selectResolvedAvatar` | Fall back to the default avatar for an id this version does not know |
| `avatarSlice`, `setAvatar`, `selectAvatar` | The store, mounted at `avatar` |

## Rules

- The raw state keeps an id written by a newer app version untouched, so two app versions never overwrite each other's choice. Only display goes through `resolveAvatar`.
- Which ids the picker offers, in which order, and the CDN urls belong to `@features/platform-avatar`.
