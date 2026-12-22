import { fetchEstimatedFees } from "../../network/api";
import { craftTransaction } from "./craftTransaction";
import { FILECOIN_GAS_LIMIT_PARAMETER } from "./estimateFees";
import { combine } from "./combine";

jest.mock("../../network/api");
jest.mock("@ledgerhq/logs");
// Mock the iso-filecoin-backed validator so synthetic test addresses pass.
jest.mock("../../network/addresses", () => {
  const actual = jest.requireActual("../../network/addresses");
  return {
    ...actual,
    validateAddress: (input: string) => {
      const real = actual.validateAddress(input);
      if (real.isValid) return real;
      return {
        isValid: input !== "INVALID",
        parsedAddress: { toString: () => input },
      };
    },
  };
});
jest.mock("../../erc20/tokenAccounts", () => ({
  abiEncodeTransferParams: (_recipient: string, _amount: string) => "0xencoded",
  encodeTxnParams: (_data: string) => "encoded-params",
}));
// Mock iso-filecoin/message Message so we don't hit real address checksum
// validation inside serialize() — that is covered by integration tests, not units.
jest.mock("iso-filecoin/message", () => ({
  Message: class {
    version: number;
    to: string;
    from: string;
    nonce: number;
    value: string;
    gasLimit: number;
    gasFeeCap: string;
    gasPremium: string;
    method: number;
    params: string | undefined;
    constructor(msg: Record<string, unknown>) {
      this.version = (msg.version as number) ?? 0;
      this.to = msg.to as string;
      this.from = msg.from as string;
      this.nonce = msg.nonce as number;
      this.value = msg.value as string;
      this.gasLimit = msg.gasLimit as number;
      this.gasFeeCap = msg.gasFeeCap as string;
      this.gasPremium = msg.gasPremium as string;
      this.method = msg.method as number;
      this.params = msg.params as string | undefined;
    }
    serialize(): Uint8Array {
      return new Uint8Array([0xde, 0xad, 0xbe, 0xef]);
    }
  },
}));

const mockedFetch = fetchEstimatedFees as jest.MockedFunction<typeof fetchEstimatedFees>;

function mockFees() {
  mockedFetch.mockResolvedValue({
    gas_limit: 1_000_000,
    gas_fee_cap: "150000",
    gas_premium: "125000",
    nonce: 5,
  });
}

describe("craftTransaction", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockFees();
  });

  it("native intent produces a base64 string that combine can parse", async () => {
    const intent = {
      intentType: "transaction" as const,
      type: "send" as const,
      sender: "f1abjxfbp274xpdqcpuaykwkfb43omjotacm2p3za",
      recipient: "f1z4nykg7q6q5qnxs7h4zknhlqbqhq5jxcqm5qw4y",
      amount: 1_000_000_000_000_000_000n,
      asset: { type: "native" as const },
      useAllAmount: false,
    };

    const crafted = await craftTransaction(intent);
    expect(typeof crafted.transaction).toBe("string");

    // Round-trip: combine should produce a parseable BroadcastTransactionRequest
    const combined = combine(crafted.transaction, ["c2ln"]);
    const parsed = JSON.parse(combined);
    expect(parsed.message.nonce).toBe(5);
    expect(parsed.message.value).toBe("1000000000000000000");
    expect(parsed.message.method).toBe(0);
  });

  describe("native method choice", () => {
    const F4_RECIPIENT = "f410fncojwmrseefktoco6rcnb3zv2eiqfli7muhvqma";
    const ETH_RECIPIENT = "0x689c9b3232210aa9b84ef444d0ef35d11102ad1f";
    const INVOKE_EVM = 3844450837;

    const nativeIntentTo = (recipient: string) => ({
      intentType: "transaction" as const,
      type: "send" as const,
      sender: "f1abjxfbp274xpdqcpuaykwkfb43omjotacm2p3za",
      recipient,
      amount: 1_000n,
      asset: { type: "native" as const },
      useAllAmount: false,
    });

    const craftedMessage = async (recipient: string) =>
      JSON.parse((await craftTransaction(nativeIntentTo(recipient))).transaction).message;

    it.each([
      ["f1", "f1z4nykg7q6q5qnxs7h4zknhlqbqhq5jxcqm5qw4y", 0],
      ["f410", F4_RECIPIENT, INVOKE_EVM],
      ["0x", ETH_RECIPIENT, INVOKE_EVM],
    ])(
      "crafts and estimates a send to an %s recipient with method %s",
      async (_kind, recipient, method) => {
        const message = await craftedMessage(recipient);

        expect(message.method).toBe(method);
        expect(message.params).toBe("");
        expect(mockedFetch).toHaveBeenLastCalledWith(
          expect.objectContaining({ methodNum: method }),
        );
      },
    );

    it("targets the f410 form of a 0x recipient", async () => {
      const message = await craftedMessage(ETH_RECIPIENT);

      expect(message.to).toBe(F4_RECIPIENT);
    });
  });

  it("throws on unknown asset type (no silent native fallback)", async () => {
    const intent = {
      intentType: "transaction" as const,
      type: "send" as const,
      sender: "f1abjxfbp274xpdqcpuaykwkfb43omjotacm2p3za",
      recipient: "f1z4nykg7q6q5qnxs7h4zknhlqbqhq5jxcqm5qw4y",
      amount: 100n,
      asset: { type: "spl-token" as unknown as "native" },
      useAllAmount: false,
    };

    await expect(craftTransaction(intent)).rejects.toThrow(/Unsupported asset type/);
  });

  it("fetches the nonce when the intent has no sequence", async () => {
    const intent = {
      intentType: "transaction" as const,
      type: "send" as const,
      sender: "f1abjxfbp274xpdqcpuaykwkfb43omjotacm2p3za",
      recipient: "f1z4nykg7q6q5qnxs7h4zknhlqbqhq5jxcqm5qw4y",
      amount: 1_000n,
      asset: { type: "native" as const },
      useAllAmount: false,
    };

    await craftTransaction(intent);
    expect(mockedFetch).toHaveBeenCalledTimes(2);
    expect(mockedFetch).toHaveBeenNthCalledWith(1, { from: intent.sender, to: intent.sender });
  });

  it("uses custom fees when provided (skips fetchEstimatedFees for gas)", async () => {
    const intent = {
      intentType: "transaction" as const,
      type: "send" as const,
      sender: "f1sender",
      recipient: "f1recipient",
      amount: 1_000n,
      asset: { type: "native" as const },
      useAllAmount: false,
    };
    const customFees = {
      value: 100n,
      parameters: {
        gasFeeCap: "200",
        [FILECOIN_GAS_LIMIT_PARAMETER]: "500000",
        gasPremium: "100",
      },
    };

    const crafted = await craftTransaction(intent, customFees);
    const parsed = JSON.parse(crafted.transaction);
    expect(parsed.message.gasFeeCap).toBe("200");
    expect(parsed.message.gasLimit).toBe(500000);
    expect(parsed.message.gasPremium).toBe("100");
    // Only 1 call for nonce, none for gas
    expect(mockedFetch).toHaveBeenCalledTimes(1);
  });

  it("crafts ERC-20 token transfer with InvokeEVM method", async () => {
    const intent = {
      intentType: "transaction" as const,
      type: "send" as const,
      sender: "f1sender",
      recipient: "0xrecipient",
      amount: 5_000n,
      asset: { type: "erc20" as const, assetReference: "0xcontract" },
      useAllAmount: false,
    };

    const crafted = await craftTransaction(intent);
    const parsed = JSON.parse(crafted.transaction);
    expect(parsed.message.method).toBe(3844450837);
    expect(parsed.message.value).toBe("0");
    expect(parsed.message.params).toBe("encoded-params");
  });

  it("throws on invalid sender address", async () => {
    const intent = {
      intentType: "transaction" as const,
      type: "send" as const,
      sender: "INVALID",
      recipient: "f1recipient",
      amount: 1_000n,
      asset: { type: "native" as const },
      useAllAmount: false,
    };

    await expect(craftTransaction(intent)).rejects.toThrow(/Invalid sender address/);
  });

  describe("nonce", () => {
    const intent = {
      intentType: "transaction" as const,
      type: "send" as const,
      sender: "f1sender",
      recipient: "f1recipient",
      amount: 1_000n,
      asset: { type: "native" as const },
      useAllAmount: false,
    };

    it.each([7n, 0n])("uses the intent sequence %s without reading the network", async sequence => {
      const crafted = await craftTransaction({ ...intent, sequence });
      expect(JSON.parse(crafted.transaction).message.nonce).toBe(Number(sequence));
      expect(mockedFetch).toHaveBeenCalledTimes(1);
      expect(mockedFetch).not.toHaveBeenCalledWith({ from: "f1sender", to: "f1sender" });
    });

    it("reads the network nonce when the sequence is undefined", async () => {
      const crafted = await craftTransaction({ ...intent, sequence: undefined });
      expect(JSON.parse(crafted.transaction).message.nonce).toBe(5);
    });
  });

  describe("gas fee parameters", () => {
    const intent = {
      intentType: "transaction" as const,
      type: "send" as const,
      sender: "f1sender",
      recipient: "f1recipient",
      amount: 1_000n,
      asset: { type: "native" as const },
      useAllAmount: false,
    };

    it("estimates the gas when the parameters hold only generic keys", async () => {
      const crafted = await craftTransaction(intent, {
        value: 0n,
        parameters: { fees: undefined, feesStrategy: undefined, gasLimit: undefined },
      });
      const parsed = JSON.parse(crafted.transaction);
      expect(parsed.message.gasFeeCap).toBe("150000");
      expect(parsed.message.gasLimit).toBe(1_000_000);
      expect(parsed.message.gasPremium).toBe("125000");
      expect(mockedFetch).toHaveBeenCalledTimes(2);
    });

    it("estimates the gas when the parameters are empty", async () => {
      const crafted = await craftTransaction(intent, { value: 0n, parameters: {} });
      expect(JSON.parse(crafted.transaction).message.gasFeeCap).toBe("150000");
      expect(mockedFetch).toHaveBeenCalledTimes(2);
    });

    it("estimates the gas for a partial set instead of crafting with a zero fee cap", async () => {
      const crafted = await craftTransaction(intent, {
        value: 0n,
        parameters: { gasFeeCap: 200n, gasPremium: 100n },
      });
      const parsed = JSON.parse(crafted.transaction);
      expect(parsed.message.gasFeeCap).toBe("150000");
      expect(parsed.message.gasLimit).toBe(1_000_000);
      expect(mockedFetch).toHaveBeenCalledTimes(2);
    });

    it("uses a complete set of bigint values without estimating the gas", async () => {
      const crafted = await craftTransaction(intent, {
        value: 0n,
        parameters: {
          gasFeeCap: 200n,
          [FILECOIN_GAS_LIMIT_PARAMETER]: 500_000n,
          gasPremium: 100n,
        },
      });
      const parsed = JSON.parse(crafted.transaction);
      expect(parsed.message.gasFeeCap).toBe("200");
      expect(parsed.message.gasLimit).toBe(500_000);
      expect(parsed.message.gasPremium).toBe("100");
      expect(mockedFetch).toHaveBeenCalledTimes(1);
    });

    it("estimates the gas when the set holds only the framework gasLimit", async () => {
      const crafted = await craftTransaction(intent, {
        value: 0n,
        parameters: { gasFeeCap: 200n, gasLimit: 500_000n, gasPremium: 100n },
      });
      const parsed = JSON.parse(crafted.transaction);
      expect(parsed.message.gasLimit).toBe(1_000_000);
      expect(parsed.message.gasFeeCap).toBe("150000");
      expect(mockedFetch).toHaveBeenCalledTimes(2);
    });

    it("estimates the gas when the set is complete except filecoinGasLimit", async () => {
      await craftTransaction(intent, {
        value: 0n,
        parameters: { gasFeeCap: 200n, gasPremium: 100n },
      });
      expect(mockedFetch).toHaveBeenCalledTimes(2);
    });

    it("signs the gas it is given and estimates nothing for the transfer", async () => {
      const crafted = await craftTransaction(
        { ...intent, sequence: 7n },
        {
          value: 0n,
          parameters: {
            gasFeeCap: "101",
            [FILECOIN_GAS_LIMIT_PARAMETER]: "202",
            gasPremium: "3",
          },
        },
      );
      const { message } = JSON.parse(crafted.transaction);
      expect([message.gasFeeCap, message.gasLimit, message.gasPremium, message.nonce]).toEqual([
        "101",
        202,
        "3",
        7,
      ]);
      expect(mockedFetch).not.toHaveBeenCalled();
    });

    it("estimates the gas when customFees is absent", async () => {
      const crafted = await craftTransaction(intent);
      expect(JSON.parse(crafted.transaction).message.gasPremium).toBe("125000");
      expect(mockedFetch).toHaveBeenCalledTimes(2);
    });
  });
});
