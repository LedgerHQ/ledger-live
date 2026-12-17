# @features/flow-avatar-picker

> [!CAUTION]
> **Status: UNSTABLE**. New package, in active development.

The "Choose your icon" flow: the user picks an icon and a colour for their avatar, sees the result in a preview, and applies it to the profile. Nothing is saved until the user applies; closing the picker discards the draft.

## Exports

| Export | What it is |
| --- | --- |
| `AvatarPicker` | The flow, controlled by its parent through `isOpen` and `onClose` |
| `AvatarPickerProps` | The props of `AvatarPicker` |

## Structure

One view model (`useAvatarPickerViewModel`) serves two views: a Lumen bottom sheet on native (`AvatarPickerView.native.tsx`) and a Lumen dialog on web (`AvatarPickerView.web.tsx`). Their shared contract is `AvatarPickerView.types.ts`. The wording comes from `copy/useAvatarPickerCopy.ts`, the options offered by the CDN manifest through `useAvatarCatalogue` of `@features/platform-avatar`, and the choice is saved with `setAvatar` from `@domain/entity-avatar`.

## What the app provides

- A redux store with the `avatar` reducer (`@domain/entity-avatar`), the `featureFlags` reducer (`@shared/feature-flags`) and the `lwIconsApi` of `@shared/api-services` (`lwIconsService` with `LW_ICONS_CDN_URL`), which `@features/platform-avatar` reads the catalogue from.
- `@shared/i18n`, with the `avatar.picker.*` keys in its English catalog.
- On native, the queued bottom sheet provider of `@shared/ui-queued-bottom-sheet`.

## What the user sees

- The manifest is read when the picker opens, not before, then served from the cache on the next openings.
- While the manifest loads, a spinner (labelled for screen readers) replaces the options. If it fails, an error message and a retry button do. Apply stays disabled until the options are there.
- Every icon and colour the manifest lists is offered, the default ones first. An icon or a colour is named after its id (`beer` becomes "Beer"), so a new avatar on the CDN needs no wording.
- When the saved avatar is not in the manifest, the default one is selected.

## Tracking

- Screen: `Avatar selection`, sent each time the picker opens.
- Event: `button_clicked` with `button: "apply"`, `page: "Avatar selection"`, `icon` and `colour`, sent when the user applies.
