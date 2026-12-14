const getCeloClientMock = jest.fn();
const readContractMock = jest.fn();

jest.mock("../../network/client", () => ({
  getCeloClient: (...args: unknown[]) => getCeloClientMock(...args),
}));

import { celoCoinConfig } from "../../fixtures/config";
import type { CeloCoinConfig } from "../../config";

const loadRegistryModule = (): typeof import("../../network/registry") =>
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  require("../../network/registry");

describe("network/registry", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.resetModules();
    getCeloClientMock.mockReturnValue({
      readContract: readContractMock,
    });
  });

  it("resolves a contract address from the on-chain registry", async () => {
    const { getRegistryAddressFor } = loadRegistryModule();
    const accountsAddress = "0x000000000000000000000000000000000000aa10";
    readContractMock.mockResolvedValue(accountsAddress);

    const result = await getRegistryAddressFor(celoCoinConfig, "Accounts");

    expect(result).toBe(accountsAddress);
    expect(readContractMock).toHaveBeenCalledWith({
      address: "0x000000000000000000000000000000000000ce10",
      abi: expect.anything(),
      functionName: "getAddressForString",
      args: ["Accounts"],
    });
  });

  it("caches lookups for the same contract name", async () => {
    const { getRegistryAddressFor } = loadRegistryModule();
    readContractMock.mockResolvedValue("0x000000000000000000000000000000000000aa10");

    const first = await getRegistryAddressFor(celoCoinConfig, "Accounts");
    const second = await getRegistryAddressFor(celoCoinConfig, "Accounts");

    expect(first).toBe(second);
    expect(readContractMock).toHaveBeenCalledTimes(1);
  });

  it("does not reuse cache entries across different contract names", async () => {
    const { getRegistryAddressFor } = loadRegistryModule();
    readContractMock.mockImplementation(async ({ args }: { args: [string] }) =>
      args[0] === "Accounts"
        ? "0x000000000000000000000000000000000000aa10"
        : "0x000000000000000000000000000000000000ce10",
    );

    await getRegistryAddressFor(celoCoinConfig, "Accounts");
    await getRegistryAddressFor(celoCoinConfig, "Election");

    expect(readContractMock).toHaveBeenCalledTimes(2);
  });

  it("reads the registry again for the same name on a different node uri", async () => {
    const { getRegistryAddressFor } = loadRegistryModule();
    readContractMock.mockResolvedValue("0x000000000000000000000000000000000000aa10");
    const otherNode: CeloCoinConfig = {
      ...celoCoinConfig,
      node: { type: "external", uri: "https://other-celo-rpc.example" },
    };

    await getRegistryAddressFor(celoCoinConfig, "Accounts");
    await getRegistryAddressFor(otherNode, "Accounts");
    await getRegistryAddressFor(otherNode, "Accounts");

    expect(readContractMock).toHaveBeenCalledTimes(2);
    expect(getCeloClientMock).toHaveBeenNthCalledWith(1, celoCoinConfig);
    expect(getCeloClientMock).toHaveBeenNthCalledWith(2, otherNode);
  });

  it("replaces the cache when the configured ttl changes", async () => {
    const { getRegistryAddressFor } = loadRegistryModule();
    readContractMock.mockResolvedValue("0x000000000000000000000000000000000000aa10");
    const shortTtl: CeloCoinConfig = {
      ...celoCoinConfig,
      node: { ...celoCoinConfig.node, registryCacheTtlMs: 5000 },
    };

    await getRegistryAddressFor(celoCoinConfig, "Accounts");
    await getRegistryAddressFor(shortTtl, "Accounts");
    await getRegistryAddressFor(shortTtl, "Accounts");

    expect(readContractMock).toHaveBeenCalledTimes(2);
  });
});
