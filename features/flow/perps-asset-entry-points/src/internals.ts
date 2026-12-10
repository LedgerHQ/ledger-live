// Private to the package: no barrel re-exports this file.
export const PERPS_ASSET_CTA_TRACKING_ID = "perps";
export const PERPS_GLOBAL_SEARCH_TRACKING_ID = "perps global search";
export const PERPS_GLOBAL_SEARCH_ALL_ASSETS = "all";

export const PERPS_ASSET_CTA_TEST_IDS = {
  section: "asset-detail-perps-cta",
  button: "asset-detail-perps-cta-button",
} as const;

export const PERPS_SEARCH_SECTION_TEST_IDS = {
  section: "global-search-perps-section",
  seeAll: "global-search-perps-see-all",
  item: (assetId: string) => `global-search-perps-item-${assetId}`,
} as const;
