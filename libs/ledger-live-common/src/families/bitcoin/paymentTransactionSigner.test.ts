import { paymentTransactionParameters } from "@ledgerhq/coin-bitcoin-utxo/api";
import {
  signPsbtWithPaymentTransaction,
  type PaymentTransactionApp,
} from "./paymentTransactionSigner";

jest.mock("@ledgerhq/coin-bitcoin-utxo/api", () => ({
  paymentTransactionParameters: jest.fn(),
}));

const parameters = {
  network: "litecoin",
  inputs: [
    {
      txid: "aa",
      vout: 0,
      value: "100",
      prevTxHex: "01aa",
      sequence: 0xfffffffd,
      path: "84'/2'/0'/0/3",
    },
    { txid: "bb", vout: 1, value: "200", prevTxHex: "01bb", sequence: 0xfffffffd },
    { txid: "cc", vout: 2, value: "300", prevTxHex: "01cc", sequence: 0xfffffffd },
  ],
  outputScriptHex: "0102",
  changeOutputIndex: 1,
  changePath: "84'/2'/0'/1/4",
  sigHashType: 1,
  segwit: true,
  additionals: ["bech32"],
  hasExtraData: false,
};

const appOf = () => {
  const app = {
    splitTransaction: jest.fn((hex: string) => ({ hex })),
    createPaymentTransaction: jest.fn(async () => "signed"),
  };
  return app;
};

describe("signPsbtWithPaymentTransaction", () => {
  beforeEach(() => {
    jest.mocked(paymentTransactionParameters).mockReturnValue(parameters as never);
  });

  it("hands the app the payment the PSBT describes, and returns what it signed", async () => {
    const app = appOf();

    const signed = await signPsbtWithPaymentTransaction(
      app as unknown as PaymentTransactionApp,
      { network: "litecoin" } as never,
      "psbt",
      { path: "84'/2'/0'/0/0", inputPaths: ["unused", "84'/2'/0'/0/1"] },
    );

    expect(signed).toBe("signed");
    expect(paymentTransactionParameters).toHaveBeenCalledWith({ network: "litecoin" }, "psbt");
    expect(app.splitTransaction).toHaveBeenCalledWith("01aa", true, false, ["bech32"]);
    expect(app.createPaymentTransaction).toHaveBeenCalledWith({
      inputs: [
        [{ hex: "01aa" }, 0, null, 0xfffffffd],
        [{ hex: "01bb" }, 1, null, 0xfffffffd],
        [{ hex: "01cc" }, 2, null, 0xfffffffd],
      ],
      // The PSBT's path first, then the framework's input path, then the account's.
      associatedKeysets: ["84'/2'/0'/0/3", "84'/2'/0'/0/1", "84'/2'/0'/0/0"],
      changePath: "84'/2'/0'/1/4",
      outputScriptHex: "0102",
      sigHashType: 1,
      segwit: true,
      additionals: ["bech32"],
    });
  });

  it("passes the lock time and expiry height of the formats that carry them", async () => {
    jest.mocked(paymentTransactionParameters).mockReturnValue({
      ...parameters,
      changePath: undefined,
      lockTime: 42,
      expiryHeight: "00000010",
    } as never);
    const app = appOf();

    await signPsbtWithPaymentTransaction(
      app as unknown as PaymentTransactionApp,
      {} as never,
      "psbt",
      {
        path: "44'/3'/0'/0/0",
      },
    );

    const [arg] = app.createPaymentTransaction.mock.calls[0] as unknown as [
      Record<string, unknown>,
    ];
    expect(arg.lockTime).toBe(42);
    expect(arg.expiryHeight).toEqual(Buffer.from("00000010", "hex"));
    expect(arg).not.toHaveProperty("changePath");
  });
});
