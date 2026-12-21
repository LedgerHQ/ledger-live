# @domain/api-avatar

> [!CAUTION]
> **Status: UNSTABLE**. New package, in active development.

Reads the avatar catalogue (the icon and colour ids on offer) from the manifest of the lw-icons CDN,
`/Avatars/v1/manifest.json`. The entity keeps no list of ids: this endpoint is where they come from.

- `api.ts` - `avatarApi` and the `useGetAvatarCatalogueQuery` hook. The response is validated with
  `AvatarCatalogueSchema` from `@domain/entity-avatar`; a wrong shape ends in the query `error`, not in
  a crash. Ids the app does not know are kept.

The endpoint is injected into `lwIconsApi` of [`@shared/api-services`](../../../shared/api-services/README.md),
so this package owns no base URL and no reducer. The app registers the service with
`lwIconsService(() => ({ lwIconsCdnUrl }))` and imports the hook from here, which runs the injection.
