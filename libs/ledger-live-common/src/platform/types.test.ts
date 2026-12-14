import catalogDappManifests from "./__fixtures__/catalogDappManifests.json";
import {
  DappProvidersSchema,
  LiveAppManifestDappSchema,
  LiveAppManifestEvmDappSchema,
  LiveAppManifestSolanaDappSchema,
} from "./types";

const solanaDapp = {
  provider: "solana",
  nanoApp: "Solana",
  networks: [
    {
      currency: "solana",
      cluster: "mainnet-beta",
      nodeURL: "https://solana-dapps.example.com",
    },
  ],
};

describe("LiveAppManifestDappSchema", () => {
  it.each(catalogDappManifests.map(({ id, dapp }) => [id, dapp]))(
    "parses the %s catalog manifest without changing it",
    (_id, dapp) => {
      expect(LiveAppManifestDappSchema.parse(dapp)).toEqual(dapp);
    },
  );

  it("parses a solana dapp with a cluster per network", () => {
    expect(LiveAppManifestDappSchema.parse(solanaDapp)).toEqual(solanaDapp);
  });

  it("rejects a solana network identified by an EVM chainID", () => {
    const result = LiveAppManifestDappSchema.safeParse({
      ...solanaDapp,
      networks: [{ currency: "solana", chainID: 101 }],
    });

    expect(result.success).toBe(false);
  });

  it("rejects an unknown solana cluster", () => {
    const result = LiveAppManifestDappSchema.safeParse({
      ...solanaDapp,
      networks: [{ currency: "solana", cluster: "localnet" }],
    });

    expect(result.success).toBe(false);
  });

  it("rejects an evm network without chainID", () => {
    const result = LiveAppManifestDappSchema.safeParse({
      provider: "evm",
      nanoApp: "Ethereum",
      networks: [{ currency: "ethereum" }],
    });

    expect(result.success).toBe(false);
  });

  it("rejects a network without currency for every family", () => {
    const evmResult = LiveAppManifestDappSchema.safeParse({
      provider: "evm",
      nanoApp: "Ethereum",
      networks: [{ chainID: 1 }],
    });
    const solanaResult = LiveAppManifestDappSchema.safeParse({
      ...solanaDapp,
      networks: [{ cluster: "mainnet-beta" }],
    });

    expect(evmResult.success).toBe(false);
    expect(solanaResult.success).toBe(false);
  });

  it("rejects an unknown provider", () => {
    const result = LiveAppManifestDappSchema.safeParse({ ...solanaDapp, provider: "bitcoin" });

    expect(result.success).toBe(false);
  });

  it("has one dapp schema per provider", () => {
    const providersWithSchema = [
      LiveAppManifestEvmDappSchema.shape.provider.value,
      LiveAppManifestSolanaDappSchema.shape.provider.value,
    ];

    expect(providersWithSchema).toEqual(DappProvidersSchema.options);
  });
});
