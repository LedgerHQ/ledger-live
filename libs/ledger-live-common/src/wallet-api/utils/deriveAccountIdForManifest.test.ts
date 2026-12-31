import { LiveAppManifest } from "../../platform/types";
import { getWalletApiIdFromAccountId } from "../converters";
import { createAppManifest } from "../logic/__tests__/testHelpers";
import { deriveAccountIdForManifest } from "./deriveAccountIdForManifest";

const parentAccountId = "js:2:ethereum:0xParent:";
const tokenWalletApiAccountId = getWalletApiIdFromAccountId(
  "js:2:ethereum:0xParent:+ethereum%2Ferc20%2Fusd__coin",
);

const evmDapp: LiveAppManifest["dapp"] = {
  provider: "evm",
  nanoApp: "Ethereum",
  networks: [{ currency: "ethereum", chainID: 1 }],
};

const dappV3Manifest: LiveAppManifest = {
  ...createAppManifest("dapp-v3"),
  apiVersion: "^2.0.0",
  dapp: evmDapp,
};

const dappV2Manifest: LiveAppManifest = {
  ...createAppManifest("dapp-v2"),
  apiVersion: "^1.0.0",
  dapp: evmDapp,
};

const liveAppManifest: LiveAppManifest = {
  ...createAppManifest("live-app"),
  apiVersion: "^2.0.0",
};

describe("deriveAccountIdForManifest", () => {
  it("returns the Wallet API id of the given account for a v3 dapp", () => {
    expect(
      deriveAccountIdForManifest(parentAccountId, tokenWalletApiAccountId, dappV3Manifest),
    ).toBe(getWalletApiIdFromAccountId(parentAccountId));
  });

  it("never returns the Ledger Live account id for a v3 dapp", () => {
    expect(
      deriveAccountIdForManifest(parentAccountId, tokenWalletApiAccountId, dappV3Manifest),
    ).not.toBe(parentAccountId);
  });

  it("returns the given Wallet API id for a dapp below v3", () => {
    expect(
      deriveAccountIdForManifest(parentAccountId, tokenWalletApiAccountId, dappV2Manifest),
    ).toBe(tokenWalletApiAccountId);
  });

  it("returns the given Wallet API id for a live app", () => {
    expect(
      deriveAccountIdForManifest(parentAccountId, tokenWalletApiAccountId, liveAppManifest),
    ).toBe(tokenWalletApiAccountId);
  });
});
