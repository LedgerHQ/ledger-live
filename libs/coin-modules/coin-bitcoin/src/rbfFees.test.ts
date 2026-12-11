import { TEST_CONFIG } from "./__tests__/fixtures/coinConfig";
import { DEFAULT_RBF_MIN_BUMP_RATIO } from "./constants";
import BigNumber from "bignumber.js";
import { Transaction as BitcoinTransaction } from "bitcoinjs-lib";
import { getWalletAccount } from "./getWalletAccount";
import { getIncrementalFeeFloorSatVb } from "@ledgerhq/wallet-btc/utils";
import type { TX } from "@ledgerhq/wallet-btc/storage/types";
import * as rbfFees from "./rbfFees";

const { getUtxoValue, getMinReplacementFeeRateSatVb, getUnconfirmedDescendantsFeeSat } = rbfFees;

jest.mock("bitcoinjs-lib", () => ({
  Transaction: {
    fromHex: jest.fn(),
  },
}));

jest.mock("./getWalletAccount", () => ({
  getWalletAccount: jest.fn(),
}));

jest.mock("@ledgerhq/wallet-btc/utils", () => ({
  ...jest.requireActual("@ledgerhq/wallet-btc/utils"),
  getIncrementalFeeFloorSatVb: jest.fn(),
}));

type MockExplorer = {
  getTxHex: jest.Mock<Promise<string>, [string]>;
};

describe("rbfFees", () => {
  let mockExplorer: MockExplorer;
  let mockWalletAccount: any;
  const mockedFromHex = (BitcoinTransaction as any).fromHex as jest.Mock;

  beforeEach(() => {
    jest.clearAllMocks();

    mockExplorer = {
      getTxHex: jest.fn(),
    };

    mockWalletAccount = {
      xpub: {
        explorer: mockExplorer,
        storage: { getTxs: jest.fn().mockReturnValue([]) },
      },
    };

    (getWalletAccount as jest.Mock).mockReturnValue(mockWalletAccount);
  });

  describe("getUtxoValue", () => {
    it("returns the value of the specified output index", async () => {
      mockExplorer.getTxHex.mockResolvedValue("tx-hex");
      const txMock = {
        outs: [{ value: 1000 }, { value: 2000 }],
      };
      mockedFromHex.mockReturnValue(txMock);

      const result = await getUtxoValue(mockWalletAccount, "some-txid", 1);

      expect(mockExplorer.getTxHex).toHaveBeenCalledWith("some-txid");
      expect(mockedFromHex).toHaveBeenCalledWith("tx-hex");
      expect(result).toBe(2000);
    });

    it("throws if the output index does not exist", async () => {
      mockExplorer.getTxHex.mockResolvedValue("tx-hex");
      const txMock = {
        outs: [{ value: 1000 }],
      };
      mockedFromHex.mockReturnValue(txMock);

      await expect(getUtxoValue(mockWalletAccount, "some-txid", 1)).rejects.toThrow(
        "Output index 1 does not exist",
      );
    });
  });

  describe("getMinReplacementFeeRateSatVb", () => {
    it("computes minimum replacement fee rate according to RBF policy", async () => {
      const vsize = 100;

      const originalTx = {
        ins: [
          {
            sequence: 0,
            hash: Uint8Array.from([1, 2, 3]),
            index: 0,
          },
        ],
        outs: [{ value: 1000 }],
        virtualSize: () => vsize,
      };

      const utxoFundingTx = {
        outs: [{ value: 2000 }],
      };

      mockExplorer.getTxHex.mockImplementation((txid: string) => {
        if (txid === "orig-txid") return Promise.resolve("orig-tx-hex");
        if (txid === "030201") return Promise.resolve("utxo-tx-hex");
        return Promise.resolve("unexpected");
      });

      mockedFromHex
        .mockImplementationOnce(() => originalTx)
        .mockImplementationOnce(() => utxoFundingTx);

      (getIncrementalFeeFloorSatVb as jest.Mock).mockResolvedValue(new BigNumber(2));

      const result = await getMinReplacementFeeRateSatVb(TEST_CONFIG, {
        account: {} as any,
        originalTxId: "orig-txid",
      });
      expect(result.toNumber()).toBe(12);
      expect(getIncrementalFeeFloorSatVb).toHaveBeenCalledWith(
        mockExplorer,
        new BigNumber(10),
        DEFAULT_RBF_MIN_BUMP_RATIO,
      );
      expect(mockExplorer.getTxHex).toHaveBeenCalledWith("orig-txid");
      expect(mockExplorer.getTxHex).toHaveBeenCalledWith("030201");
    });

    it("returns at least old fee rate + 1 when incremental relay fee is 0 (RBF requires strictly greater)", async () => {
      const vsize = 100;
      const originalTx = {
        ins: [
          {
            sequence: 0,
            hash: Uint8Array.from([1, 2, 3]),
            index: 0,
          },
        ],
        outs: [{ value: 1000 }],
        virtualSize: () => vsize,
      };
      const utxoFundingTx = { outs: [{ value: 2000 }] };

      mockExplorer.getTxHex.mockImplementation((txid: string) => {
        if (txid === "orig-txid") return Promise.resolve("orig-tx-hex");
        if (txid === "030201") return Promise.resolve("utxo-tx-hex");
        return Promise.resolve("unexpected");
      });

      mockedFromHex
        .mockImplementationOnce(() => originalTx)
        .mockImplementationOnce(() => utxoFundingTx);

      (getIncrementalFeeFloorSatVb as jest.Mock).mockResolvedValue(new BigNumber(0));

      const result = await getMinReplacementFeeRateSatVb(TEST_CONFIG, {
        account: {} as any,
        originalTxId: "orig-txid",
      });
      expect(result.toNumber()).toBe(11);
    });

    it("leaves the descendants' fees out of the rate, for the minimum replacement fee to carry", async () => {
      const vsize = 100;
      const originalTx = {
        ins: [{ sequence: 0, hash: Uint8Array.from([1, 2, 3]), index: 0 }],
        outs: [{ value: 1000 }],
        virtualSize: () => vsize,
      };
      const utxoFundingTx = { outs: [{ value: 2000 }] };
      mockExplorer.getTxHex.mockImplementation((txid: string) =>
        Promise.resolve(txid === "orig-txid" ? "orig-tx-hex" : "utxo-tx-hex"),
      );
      mockedFromHex
        .mockImplementationOnce(() => originalTx)
        .mockImplementationOnce(() => utxoFundingTx);
      (getIncrementalFeeFloorSatVb as jest.Mock).mockResolvedValue(new BigNumber(2));
      mockWalletAccount.xpub.storage.getTxs.mockReturnValue([
        storedTx({ id: "child", spends: ["orig-txid"], fees: 300 }),
      ]);

      const result = await getMinReplacementFeeRateSatVb(TEST_CONFIG, {
        account: {} as any,
        originalTxId: "orig-txid",
      });

      expect(result.toNumber()).toBe(12);
      expect(mockWalletAccount.xpub.storage.getTxs).not.toHaveBeenCalled();
    });

    it("returns zero when original tx is not RBF enabled", async () => {
      mockExplorer.getTxHex.mockResolvedValue("orig-tx-hex");
      const nonRbfTx = {
        ins: [{ sequence: 0xffffffff }],
        outs: [{ value: 1000 }],
        virtualSize: () => 100,
      };
      mockedFromHex.mockReturnValue(nonRbfTx);
      (getIncrementalFeeFloorSatVb as jest.Mock).mockResolvedValue(new BigNumber(2));

      const result = await getMinReplacementFeeRateSatVb(TEST_CONFIG, {
        account: {} as any,
        originalTxId: "orig-txid",
      });
      expect(result.toNumber()).toBe(0);
    });
  });

  describe("getUnconfirmedDescendantsFeeSat", () => {
    it("sums the fees of unconfirmed children and grandchildren", () => {
      const txs = [
        storedTx({ id: "child", spends: ["parent"], fees: 141 }),
        storedTx({ id: "grandchild", spends: ["child"], fees: 200 }),
      ];

      expect(getUnconfirmedDescendantsFeeSat(txs, "parent").toNumber()).toBe(341);
    });

    it("ignores confirmed and unrelated transactions", () => {
      const txs = [
        storedTx({ id: "confirmed-child", spends: ["parent"], fees: 141, confirmed: true }),
        storedTx({ id: "unrelated", spends: ["other"], fees: 500 }),
      ];

      expect(getUnconfirmedDescendantsFeeSat(txs, "parent").toNumber()).toBe(0);
    });

    it("counts a descendant once when storage lists it for several addresses", () => {
      const child = storedTx({ id: "child", spends: ["parent"], fees: 141 });

      expect(getUnconfirmedDescendantsFeeSat([child, { ...child }], "parent").toNumber()).toBe(141);
    });

    it("derives the fee from input and output values when the explorer gave none", () => {
      const child = storedTx({ id: "child", spends: ["parent"], fees: undefined });

      expect(getUnconfirmedDescendantsFeeSat([child], "parent").toNumber()).toBe(564);
    });
  });
});

function storedTx({
  id,
  spends,
  fees,
  confirmed = false,
}: {
  id: string;
  spends: string[];
  fees: number | undefined;
  confirmed?: boolean;
}): TX {
  return {
    id,
    account: 1,
    index: 0,
    address: "tb1change",
    received_at: "2026-12-07T12:00:00Z",
    block: confirmed ? { height: 100, hash: "block-hash", time: "2026-12-07T12:10:00Z" } : null,
    inputs: spends.map(parentId => ({
      value: "7696377",
      output_hash: parentId,
      output_index: 1,
      sequence: 0,
    })),
    outputs: [
      {
        value: "1924094",
        address: "tb1out",
        output_hash: id,
        output_index: 0,
        block_height: null,
        rbf: true,
      },
      {
        value: "5771719",
        address: "tb1out",
        output_hash: id,
        output_index: 1,
        block_height: null,
        rbf: true,
      },
    ],
    ...(fees === undefined ? {} : { fees }),
  };
}
