import { encodeAddress } from "@polkadot/util-crypto";
import { polkadotDefaults } from "../config";
import { listOperationsPage } from "./listOperationsPage";

const mockNetwork = jest.fn();
jest.mock("@ledgerhq/live-network/network", () => ({
  __esModule: true,
  default: (...args: unknown[]) => mockNetwork(...args),
}));

const address = "1a1LcBX6hGPKg5aQ6DXZpAHCCzWjckhea4sz3P1PvL3oc4F";
const westendAddress = encodeAddress(address, 42);

const transferSignedBy = (signer: string) => ({
  hash: "0xhash",
  section: "balances",
  method: "transferKeepAlive",
  index: 1,
  signer,
  affectedAddress1: encodeAddress("5FHneW46xGXgs5mUiveU4sbTyGBzmstUspZC92UhjJM694ty", 42),
  nonce: 1,
  blockNumber: 101,
  timestamp: 1_700_000_000_000,
  isSuccess: true,
  partialFee: "10",
  amount: "1",
});

describe("listOperationsPage", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockNetwork.mockResolvedValue({ data: { extrinsics: [], rewards: [], slashes: [] } });
  });

  it.each(["westend", "assethub_westend"] as const)(
    "queries the %s indexer with the prefix-42 address",
    async currency => {
      const config = polkadotDefaults[currency];

      await listOperationsPage(jest.fn(), config, address, { minHeight: 0 });

      expect(mockNetwork.mock.lastCall[0].url).toContain(config.indexer.url);
      expect(mockNetwork.mock.lastCall[0].url).toContain(westendAddress);
    },
  );

  it.each(["polkadot", "assethub_polkadot"] as const)(
    "queries the %s indexer with the address unchanged",
    async currency => {
      await listOperationsPage(jest.fn(), polkadotDefaults[currency], address, { minHeight: 0 });

      expect(mockNetwork.mock.lastCall[0].url).toContain(address);
    },
  );

  it("lists a westend transfer signed by the account as outgoing", async () => {
    mockNetwork.mockResolvedValue({
      data: { extrinsics: [transferSignedBy(westendAddress)], rewards: [], slashes: [] },
    });

    const { items } = await listOperationsPage(jest.fn(), polkadotDefaults.westend, address, {
      minHeight: 0,
    });

    expect(items.map(op => op.type)).toEqual(["OUT"]);
  });
});
