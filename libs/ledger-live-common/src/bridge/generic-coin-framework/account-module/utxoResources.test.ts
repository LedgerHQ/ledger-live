import BigNumber from "bignumber.js";
import { bitcoinResourcesOf } from "./utxoResources";

describe("bitcoinResourcesOf", () => {
  it("maps each unspent output to the coin control's output", () => {
    const { utxos } = bitcoinResourcesOf([
      {
        txid: "aa",
        vout: 1,
        value: 150_000n,
        address: "bc1qreceive",
        derivationPath: "84'/0'/0'/0/0",
        height: 870_000,
        replaceable: false,
        change: false,
      },
      {
        txid: "bb",
        vout: 0,
        value: 2_000n,
        address: "bc1qchange",
        derivationPath: "84'/0'/0'/1/0",
        height: null,
        replaceable: true,
        change: true,
      },
    ]);

    expect(utxos).toEqual([
      {
        hash: "aa",
        outputIndex: 1,
        blockHeight: 870_000,
        address: "bc1qreceive",
        value: new BigNumber(150_000),
        rbf: false,
        isChange: false,
      },
      {
        hash: "bb",
        outputIndex: 0,
        blockHeight: null,
        address: "bc1qchange",
        value: new BigNumber(2_000),
        rbf: true,
        isChange: true,
      },
    ]);
  });

  it("gives an empty list to an account with nothing to spend", () => {
    expect(bitcoinResourcesOf([])).toEqual({ utxos: [] });
  });
});
