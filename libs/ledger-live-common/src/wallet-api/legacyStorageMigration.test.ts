import {
  LEGACY_LIVE_APP_VALUES,
  isLegacyKeyUnambiguous,
  pickLegacyValuesToMigrate,
} from "./legacyStorageMigration";
import { liveAppStorageKey } from "./storageKey";

const subscriptionKey = liveAppStorageKey("protect-prod", "SUBSCRIPTION_STATE");
const bannerKey = liveAppStorageKey("protect-prod", "DISPLAY_BANNER");

const PROTECT_STORE_IDS_IN_CATALOG = [
  "protect-prod",
  "protect-prod-discover",
  "protect-preprod",
  "protect-staging",
  "protect-local",
  "protect-local-dev",
  "protect-lumen-staging",
  "protect-lumen-preprod",
];

describe("pickLegacyValuesToMigrate", () => {
  it("moves a Recover subscription state to its current key", () => {
    expect(
      pickLegacyValuesToMigrate({ "protect-prod-SUBSCRIPTION_STATE": "BACKUP_DONE" }, {}),
    ).toEqual({ [subscriptionKey]: "BACKUP_DONE" });
  });

  it("moves a dismissed Recover banner to its current key", () => {
    expect(pickLegacyValuesToMigrate({ "protect-prod-DISPLAY_BANNER": "false" }, {})).toEqual({
      [bannerKey]: "false",
    });
  });

  it("leaves a shown banner behind, as it is the default", () => {
    expect(pickLegacyValuesToMigrate({ "protect-prod-DISPLAY_BANNER": "true" }, {})).toEqual({});
  });

  it("leaves a subscription state outside the Recover states behind", () => {
    expect(pickLegacyValuesToMigrate({ "protect-prod-SUBSCRIPTION_STATE": "FORGED" }, {})).toEqual(
      {},
    );
    expect(pickLegacyValuesToMigrate({ "protect-prod-SUBSCRIPTION_STATE": 1 }, {})).toEqual({});
  });

  it("keeps a value written under the current key since the upgrade", () => {
    expect(
      pickLegacyValuesToMigrate(
        { "protect-prod-SUBSCRIPTION_STATE": "BACKUP_DONE" },
        { [subscriptionKey]: "NO_SUBSCRIPTION" },
      ),
    ).toEqual({});
  });

  it("leaves the legacy values of other Live Apps behind", () => {
    expect(pickLegacyValuesToMigrate({ "acme-SUBSCRIPTION_STATE": "BACKUP_DONE" }, {})).toEqual({});
  });

  it("leaves the store ids that share a legacy key with another Recover store behind", () => {
    expect(
      pickLegacyValuesToMigrate(
        {
          "protect-local-dev-SUBSCRIPTION_STATE": "BACKUP_DONE",
          "protect-staging-v2-SUBSCRIPTION_STATE": "BACKUP_DONE",
        },
        {},
      ),
    ).toEqual({});
  });

  it("ignores prototype properties of the stored values", () => {
    expect(
      pickLegacyValuesToMigrate(Object.create({ "protect-prod-DISPLAY_BANNER": "false" }), {}),
    ).toEqual({});
  });
});

describe("isLegacyKeyUnambiguous", () => {
  it("is false when a shorter store id can write the same legacy key", () => {
    expect(isLegacyKeyUnambiguous("protect-prod", "STATE", ["protect"])).toBe(false);
  });

  it("is false when a longer store id can write the same legacy key", () => {
    expect(
      isLegacyKeyUnambiguous("protect-prod", "discover-STATE", ["protect-prod-discover"]),
    ).toBe(false);
  });

  it("is true when another store id only shares a prefix with the store id", () => {
    expect(isLegacyKeyUnambiguous("protect-prod", "STATE", ["protect-prod-discover"])).toBe(true);
  });

  it.each(LEGACY_LIVE_APP_VALUES.map(({ storeId, key }) => [storeId, key]))(
    "holds for %s %s against the protect store ids of the Live App catalog",
    (storeId, key) => {
      expect(isLegacyKeyUnambiguous(storeId, key, PROTECT_STORE_IDS_IN_CATALOG)).toBe(true);
    },
  );
});
