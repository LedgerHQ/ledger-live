# @features/flow-perps-asset-entry-points

> [!CAUTION]
> **Status: UNSTABLE**. New package, in active development.

Perps entry points on the global search and on the asset page of Ledger Wallet desktop and mobile.
Both open the perps live app and do not pick an asset: navigation stays in each app.

The assets and their max leverage are hardcoded in `src/perpsAssets.ts`: BTC, ETH, SOL, XRP, ZEC and
HYPE on the asset page, BTC and ETH in the global search. **This list is temporary**: no API provides
the perps markets and their max leverage yet, so the values can drift from the live app and must be
replaced once one exists. An asset is identified by its DADA primary
currency id (`bitcoin`, `ethereum`, `solana`, `ripple`, `zcash`, `hyperevm`), the id both asset pages
resolve for the asset whether it is held or not, never by its ticker.

## Exports

| Export | Description |
| --- | --- |
| `PerpsAssetCta` | The "Perpetuals" banner of an asset page. Renders nothing for an asset without a perps market. Its view is split in `.web` / `.native` |
| `PerpsAssetCtaProps` | `{ currencyId, page, onOpenPerps }` |
| `PerpsSearchSection` | The "Perpetuals" section of the default view of the global search: a header and the BTC and ETH rows. Its view is split in `.web` / `.native` |
| `PerpsSearchSectionProps` | `{ page, onOpenPerps }` |

## Feature flags

Both components render nothing unless `useServicesEntryPointsFeature()` of
`@features/flow-portfolio-services-entry-points` lists `perps`: `entryPointsServices` is enabled,
its `params.services` contains `perps`, and the perps live app flag of the platform is enabled
(`ptxPerpsLiveApp` on desktop, `ptxPerpsLiveAppMobile` on mobile).

## Analytics

| Event | When | Properties |
| --- | --- | --- |
| `button_clicked` | Banner click, before `onOpenPerps` | `button: "perps"`, `page`, `asset` (the DADA currency id, e.g. `bitcoin`) |
| `button_clicked` | Global search row or header click, before `onOpenPerps` | `button: "perps global search"`, `page`, `asset` (`bitcoin`, `ethereum` or `all` for the header) |

## Test ids

`asset-detail-perps-cta` and `asset-detail-perps-cta-button` on the banner. In the search,
`global-search-perps-section`, `global-search-perps-see-all` and
`global-search-perps-item-<asset>` (`bitcoin`, `ethereum`).

## Wording

`perpsAssetEntryPoints.*` in each app catalog.

## Usage

```tsx
import { PerpsAssetCta, PerpsSearchSection } from "@features/flow-perps-asset-entry-points";

<PerpsAssetCta currencyId="bitcoin" page="Asset" onOpenPerps={openPerps} />;
<PerpsSearchSection page="Portfolio" onOpenPerps={openPerps} />;
```
