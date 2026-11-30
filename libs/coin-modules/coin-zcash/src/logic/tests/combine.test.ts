import { finalizePczt } from "../combine";
import { testContext } from "../../test/coinConfig";

const buildTransaction = jest.fn(async () => ({ pcztHex: "01", nActionsOrchard: 2 }));
const buildIronwoodTransaction = jest.fn(async () => ({ pcztHex: "02", nActionsIronwood: 2 }));
const finalizeTransaction = jest.fn(async () => ({ txHex: "raw", txid: "id" }));
const createZCashClient = jest.fn();

jest.mock(
  "@ledgerhq/coin-zcash/network/ZCash",
  () => ({ createZCashClient: (...args: unknown[]) => createZCashClient(...args) }),
  { virtual: true },
);

const client = () => ({ buildTransaction, buildIronwoodTransaction, finalizeTransaction });

beforeEach(() => {
  jest.clearAllMocks();
  createZCashClient.mockImplementation(() => client());
});

describe("finalizePczt", () => {
  const signatures = {
    pczt: "01",
    orchardSignatures: ["aa".repeat(64)],
    transparentSignatures: ["bb".repeat(64)],
  };

  it("injects the device signatures and extracts the signed transaction", async () => {
    expect(await finalizePczt(testContext, "zcash", signatures)).toEqual({
      txHex: "raw",
      txid: "id",
    });
    expect(finalizeTransaction).toHaveBeenCalledWith(signatures);
  });

  it("reports an engine that cannot finalize", async () => {
    createZCashClient.mockImplementation(() => ({ buildTransaction }));

    await expect(finalizePczt(testContext, "zcash", signatures)).rejects.toThrow(
      "Shielded Zcash transactions are not supported in this environment",
    );
  });
});
