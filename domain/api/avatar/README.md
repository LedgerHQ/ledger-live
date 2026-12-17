# @domain/api-avatar

> [!CAUTION]
> **Status: UNSTABLE** — In active development as part of the Avatar feature.

The avatar catalogue: the icon and colour ids the lw-icons CDN serves, read from its `Avatars/v1/manifest.json`. The endpoint is injected into the `lwIconsApi` of [`@shared/api-services`](../../../shared/api-services/README.md), which owns the base url.

## Exports

| Export | What it is |
| --- | --- |
| `avatarApi`, `useGetAvatarCatalogueQuery` | The `getAvatarCatalogue` endpoint and its hook. The response is validated with `AvatarCatalogueSchema` from `@domain/entity-avatar` |
| `AVATAR_TAGS` | The cache tags of the endpoint |

## Rules

- The manifest is the only list of ids: nothing in the apps hardcodes which icons or colours exist. A new avatar is a new image on the CDN and a regenerated manifest.
- The response is kept for an hour once unused, so every screen showing the avatar shares one request.
- Who reads it, and what to show while it loads or has failed, belongs to `@features/platform-avatar`.
