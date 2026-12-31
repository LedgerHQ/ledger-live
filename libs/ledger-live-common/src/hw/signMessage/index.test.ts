import BigNumber from "bignumber.js";
import type { CryptoCurrency } from "@domain/entity-currency-crypto";
import type { Account, AnyMessage } from "@ledgerhq/types-live";
import { createFixtureCryptoCurrency } from "../../mock/fixtures/cryptoCurrencies";
import { prepareMessageToSign } from "./index";

const signResult = {
  message: "Sign results",
  rawMessage: "Sign raw results",
};
const signFunction = jest.fn(() => signResult);
const binaryFunction = jest.fn((opts: { messageHex: string }) => ({
  standard: "EIP191",
  message: `0x${opts.messageHex}`,
  rawHex: opts.messageHex,
}));
const keccakHelloHash = "1c8aff950685c2ed4bc3174f3472287b56d9517b9c948127319a09a7a36deac8";
jest.mock("../../coin-modules/registry", () => ({
  loadSetupForFamily: (family: string) => {
    switch (family) {
      case "signExistFamily":
        return {
          messageSigner: {
            prepareMessageToSign: () => signFunction(),
          },
        };
      case "binaryFamily":
        return {
          messageSigner: {
            prepareMessageToSign: () => signFunction(),
            prepareBinaryMessageToSign: (opts: { messageHex: string }) => binaryFunction(opts),
          },
        };
      case "bitcoin":
        return { messageSigner: { signMessage: () => {} } };
      default:
        return {};
    }
  },
}));

describe("prepareMessageToSign", () => {
  it("calls the perFamily function if it exists and returns its result", async () => {
    // Given
    const crypto = createFixtureCryptoCurrency("signExistFamily");
    const account = createAccount(crypto);
    const message = "whatever";

    // When
    let result: AnyMessage | undefined;
    let error: unknown = null;
    try {
      result = await prepareMessageToSign(account, message);
    } catch (err) {
      error = err;
    }

    // Then
    expect(error).toBeNull();
    expect(signFunction).toHaveBeenCalledTimes(1);
    expect(result).toEqual(signResult);
  });

  it("returns a default implementation if account is linked to a crypto able to sign but with no prepareMessageToSign function", async () => {
    // Given
    const currency = createFixtureCryptoCurrency("bitcoin");
    const account = createAccount(currency);
    const message = "4d6573736167652064652074657374";

    // // When
    const result = await prepareMessageToSign(account, message);

    // // Then
    expect(result).toEqual({
      message: "Message de test",
    });
  });

  it("adds the path to the default implementation when one is given", async () => {
    // Given
    const currency = createFixtureCryptoCurrency("bitcoin");
    const account = createAccount(currency);
    const message = "4d6573736167652064652074657374";

    // When
    const result = await prepareMessageToSign(account, message, "84'/0'/0'/0/5");

    // Then
    expect(result).toEqual({
      message: "Message de test",
      path: "84'/0'/0'/0/5",
    });
  });

  it("uses the binary preparation when the message is not valid UTF-8", async () => {
    const account = createAccount(createFixtureCryptoCurrency("binaryFamily"));

    const result = await prepareMessageToSign(account, keccakHelloHash);

    expect(binaryFunction).toHaveBeenCalledWith({ account, messageHex: keccakHelloHash });
    expect(result).toEqual({
      standard: "EIP191",
      message: `0x${keccakHelloHash}`,
      rawHex: keccakHelloHash,
    });
  });

  it("keeps the text preparation when the message is valid UTF-8 and the family supports binary", async () => {
    signFunction.mockClear();
    binaryFunction.mockClear();
    const account = createAccount(createFixtureCryptoCurrency("binaryFamily"));

    const result = await prepareMessageToSign(account, "4d6573736167652064652074657374");

    expect(signFunction).toHaveBeenCalledTimes(1);
    expect(binaryFunction).not.toHaveBeenCalled();
    expect(result).toEqual(signResult);
  });

  it("keeps a message starting with a BOM as text", async () => {
    const account = createAccount(createFixtureCryptoCurrency("bitcoin"));

    const result = await prepareMessageToSign(account, "efbbbf68690a");

    expect(result).toEqual({ message: "\uFEFFhi\n" });
  });

  it("throws BinaryMessageNotSupported when the message is not valid UTF-8 and the family has no binary preparation", async () => {
    const account = createAccount(createFixtureCryptoCurrency("bitcoin"));

    const error = await prepareMessageToSign(account, keccakHelloHash).catch(err => err);

    expect(error).toBeInstanceOf(Error);
    expect(error.name).toBe("BinaryMessageNotSupported");
    expect(error.message).toBe("Message is not valid UTF-8 and is not supported by bitcoin");
  });

  it("returns an error if account is not linked to a crypto able to sign a message", async () => {
    // Given
    const crypto = createFixtureCryptoCurrency("mycoin");
    const account = createAccount(crypto);
    const message = "whatever";

    // When
    let result: AnyMessage | undefined;
    let error: Error | null = null;
    try {
      result = await prepareMessageToSign(account, message);
    } catch (err) {
      error = err as Error;
    }

    // Then
    expect(result).toBeUndefined();
    expect(error).toEqual(Error("Crypto does not support signMessage"));
  });
});

const createAccount = (crypto: CryptoCurrency): Account => ({
  type: "Account",
  id: "ethereumjs:2:ethereum:0x01:",
  seedIdentifier: "0x01",
  derivationMode: "ethM",
  index: 0,
  freshAddress: "0x01",
  freshAddressPath: "44'/60'/0'/0/0",
  used: false,
  balance: new BigNumber("51281813126095913"),
  spendableBalance: new BigNumber("51281813126095913"),
  creationDate: new Date(),
  blockHeight: 8168983,
  currency: crypto,
  operationsCount: 0,
  operations: [],
  pendingOperations: [],
  lastSyncDate: new Date(),
  balanceHistoryCache: {
    HOUR: {
      balances: [],
      latestDate: undefined,
    },
    DAY: {
      balances: [],
      latestDate: undefined,
    },
    WEEK: {
      balances: [],
      latestDate: undefined,
    },
  },
  swapHistory: [],
});
