import {
  getDappFieldSchema,
  getDappNetworkChainId,
  getDappNetworkFieldSchema,
  getDappNetworksForProvider,
} from "./dapp";
import type { LiveAppManifest, LiveAppManifestDapp } from "./types";

const baseManifest: LiveAppManifest = {
  id: "test-dapp",
  name: "Test dApp",
  url: "https://test.app",
  homepageUrl: "https://test.app",
  platforms: ["desktop"],
  apiVersion: "2.0.0",
  manifestVersion: "2",
  branch: "stable",
  permissions: [],
  domains: [],
  categories: [],
  currencies: [],
  visibility: "complete",
  content: { shortDescription: { en: "test" }, description: { en: "test" } },
};

const withDapp = (dapp: LiveAppManifestDapp): LiveAppManifest => ({ ...baseManifest, dapp });

const evmDapp = withDapp({
  provider: "evm",
  nanoApp: "Ethereum",
  networks: [
    { currency: "ethereum", chainID: 1 },
    { currency: "polygon", chainID: 137 },
  ],
});

const solanaDapp = withDapp({
  provider: "solana",
  nanoApp: "Solana",
  networks: [{ currency: "solana", cluster: "mainnet-beta" }],
});

describe("getDappNetworkChainId", () => {
  it("returns the chain id of the network matching the currency", () => {
    expect(getDappNetworkChainId(evmDapp, "polygon")).toBe(137);
  });

  it("returns undefined when no network matches the currency", () => {
    expect(getDappNetworkChainId(evmDapp, "bsc")).toBeUndefined();
  });

  it("returns undefined for a network identified without chain id", () => {
    expect(getDappNetworkChainId(solanaDapp, "solana")).toBeUndefined();
  });

  it("returns undefined for a manifest without dapp", () => {
    expect(getDappNetworkChainId(baseManifest, "ethereum")).toBeUndefined();
  });

  it("ignores a chain id on a solana network from an unparsed manifest", () => {
    const networkWithStrayChainId = {
      currency: "solana",
      cluster: "mainnet-beta" as const,
      chainID: 1,
    };
    const manifest = withDapp({
      provider: "solana",
      nanoApp: "Solana",
      networks: [networkWithStrayChainId],
    });

    expect(getDappNetworkChainId(manifest, "solana")).toBeUndefined();
  });
});

describe("getDappFieldSchema", () => {
  it("returns the schema of a dapp field for the provider", () => {
    expect(getDappFieldSchema("solana", "nanoApp")?.safeParse("Solana").success).toBe(true);
  });

  it("returns undefined for a field the provider does not have", () => {
    expect(getDappFieldSchema("evm", "unknownField")).toBeUndefined();
  });
});

describe("getDappNetworkFieldSchema", () => {
  it("returns the schema of each provider's own network fields", () => {
    expect(getDappNetworkFieldSchema("evm", "chainID")?.safeParse(1).success).toBe(true);
    expect(getDappNetworkFieldSchema("solana", "cluster")?.safeParse("devnet").success).toBe(true);
  });

  it("returns undefined for a network field of another provider", () => {
    expect(getDappNetworkFieldSchema("solana", "chainID")).toBeUndefined();
    expect(getDappNetworkFieldSchema("evm", "cluster")).toBeUndefined();
  });
});

describe("getDappNetworksForProvider", () => {
  it("returns the networks of a dapp using the provider", () => {
    expect(getDappNetworksForProvider(evmDapp, "evm")).toEqual([
      { currency: "ethereum", chainID: 1 },
      { currency: "polygon", chainID: 137 },
    ]);
    expect(getDappNetworksForProvider(solanaDapp, "solana")).toEqual([
      { currency: "solana", cluster: "mainnet-beta" },
    ]);
  });

  it("returns undefined for a dapp using another provider", () => {
    expect(getDappNetworksForProvider(solanaDapp, "evm")).toBeUndefined();
    expect(getDappNetworksForProvider(evmDapp, "solana")).toBeUndefined();
  });

  it("returns undefined for a manifest without dapp", () => {
    expect(getDappNetworksForProvider(baseManifest, "evm")).toBeUndefined();
  });
});
