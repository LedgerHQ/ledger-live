import { CryptoCurrency } from "@domain/entity-currency-crypto";
import { LiveConfig } from "@ledgerhq/live-config/LiveConfig";
import { ethers } from "ethers";
import { getNodeApi } from "@ledgerhq/coin-evm/network";
import { getNextSequence } from "@ledgerhq/coin-evm/logic";
import { validateTransaction } from "./api";

jest.mock("@ledgerhq/coin-evm/network", () => ({
  getNodeApi: jest.fn(),
}));

jest.mock("@ledgerhq/coin-evm/logic", () => ({
  getNextSequence: jest.fn(),
}));

jest.mock("ethers", () => {
  const actual = jest.requireActual("ethers");
  return {
    ...actual,
    ethers: {
      ...actual.ethers,
      Transaction: {
        from: jest.fn(),
      },
    },
  };
});

const mockGetNodeApi = getNodeApi as jest.Mock;
const mockGetNextSequence = getNextSequence as jest.Mock;
const mockTransactionFrom = ethers.Transaction.from as jest.Mock;

describe("validateTransaction", () => {
  const mockCurrency = { id: "ethereum" } as CryptoCurrency;
  const signature = "0xsignedtx";
  const getTransaction = jest.fn();

  beforeAll(() => {
    // validateTransaction resolves config via getCurrencyConfiguration (LiveConfig); getNodeApi is
    // mocked, so a minimal entry is enough to avoid "Config not set".
    LiveConfig.setConfig({
      config_currency_ethereum: { type: "object", default: {} },
    } as never);
  });

  beforeEach(() => {
    jest.clearAllMocks();
    mockGetNodeApi.mockReturnValue({ getTransaction });
  });

  it("returns an error when transaction is already mined", async () => {
    mockTransactionFrom.mockReturnValue({
      hash: "0xhash",
      from: "0xfrom",
      nonce: 1,
    });
    getTransaction.mockResolvedValue({
      hash: "0xhash",
      blockHeight: 123,
    });

    const result = await validateTransaction(mockCurrency, { signature });

    expect(result.error?.name).toBe("InvalidTransactionError");
    expect(result.error?.message).toBe("transaction is already mined");
  });

  it("returns an error when transaction is already known", async () => {
    mockTransactionFrom.mockReturnValue({
      hash: "0xhash",
      from: "0xfrom",
      nonce: 3,
    });
    getTransaction.mockResolvedValue({
      hash: "0xhash",
      blockHeight: null,
    });

    const result = await validateTransaction(mockCurrency, { signature });

    expect(result.error?.name).toBe("InvalidTransactionError");
    expect(result.error?.message).toBe("transaction is already known");
  });

  it("returns an error when nonce is too low", async () => {
    mockTransactionFrom.mockReturnValue({
      hash: "0xhash",
      from: "0xfrom",
      nonce: 2,
    });
    getTransaction.mockRejectedValue(new Error("not found"));
    mockGetNextSequence.mockResolvedValue(5n);

    const result = await validateTransaction(mockCurrency, { signature });

    expect(result.error?.name).toBe("InvalidTransactionError");
    expect(mockGetNextSequence).toHaveBeenCalledWith(expect.anything(), "0xfrom");
  });

  it("returns no error when transaction can be broadcasted", async () => {
    mockTransactionFrom.mockReturnValue({
      hash: "0xhash",
      from: "0xfrom",
      nonce: 7,
    });
    getTransaction.mockRejectedValue(new Error("not found"));
    mockGetNextSequence.mockResolvedValue(7n);

    const result = await validateTransaction(mockCurrency, { signature });

    expect(result).toEqual({ error: undefined });
  });
});
