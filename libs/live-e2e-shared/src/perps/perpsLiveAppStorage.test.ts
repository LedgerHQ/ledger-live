import assert from "node:assert/strict";
import test from "node:test";
import { getWalletApiIdFromAccountId } from "@ledgerhq/live-common/wallet-api/converters";
import { getPerpsLiveAppStorageEntries } from "./perpsLiveAppStorage";

const ACCOUNT_ID = "js:2:hypercore:0x30Fb429E206729962c548b9a8d7E79095cC7E0E2:";
const OTHER_ACCOUNT_ID = "js:2:hypercore:0x0000000000000000000000000000000000000001:";

test("skips onboarding and selects the account", () => {
  assert.deepEqual(getPerpsLiveAppStorageEntries(ACCOUNT_ID), {
    firstTimeDone: "true",
    globalDisclaimer: JSON.stringify({ hasAccepted: true }),
    hip3Disclaimer: JSON.stringify({ hasAccepted: true }),
    currentAccountId: getWalletApiIdFromAccountId(ACCOUNT_ID),
  });
});

test("overrides the live app flags when given", () => {
  const entries = getPerpsLiveAppStorageEntries(ACCOUNT_ID, {
    featureFlags: { ptxPerpsHip3: true },
  });
  assert.equal(entries.perpsFeatureFlagOverrides, JSON.stringify({ ptxPerpsHip3: true }));
  assert.equal(entries.currentAccountId, getWalletApiIdFromAccountId(ACCOUNT_ID));
});

test("selects the account it is given", () => {
  const { currentAccountId } = getPerpsLiveAppStorageEntries(OTHER_ACCOUNT_ID);
  assert.equal(currentAccountId, getWalletApiIdFromAccountId(OTHER_ACCOUNT_ID));
  assert.notEqual(currentAccountId, getWalletApiIdFromAccountId(ACCOUNT_ID));
});

test("writes no flag overrides for empty flags", () => {
  const entries = getPerpsLiveAppStorageEntries(ACCOUNT_ID, { featureFlags: {} });
  assert.equal("perpsFeatureFlagOverrides" in entries, false);
});
