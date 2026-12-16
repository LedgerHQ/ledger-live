import type { Transaction as LegacyTransaction } from "@ledgerhq/coin-filecoin/types/index";
import BigNumber from "bignumber.js";
import type { GenericTransaction } from "../../bridge/generic-coin-framework/types";
import { fromTransactionRaw, toTransactionRaw } from "./transaction";

describe("filecoin transaction serialization", () => {
  it("round-trips a generic token send without the gas the bridge gets back from estimation", () => {
    const transaction: GenericTransaction = {
      family: "filecoin",
      mode: "send",
      amount: new BigNumber(500),
      recipient: "0x689c9b3232210aa9b84ef444d0ef35d11102ad1f",
      useAllAmount: false,
      fees: new BigNumber(20402),
      assetReference: "0x80b98d3aa09ffff255c3ba4a241111ff1262f045",
      assetOwner: "0x689c9b3232210aa9b84ef444d0ef35d11102ad1f",
      feeParameters: { gasFeeCap: "101", filecoinGasLimit: "202", gasPremium: "3" },
    };

    const raw = toTransactionRaw(transaction);

    expect(raw).toMatchObject({ mode: "send", fees: "20402" });
    expect(raw).not.toHaveProperty("feeParameters");
    const { feeParameters: _, ...persisted } = transaction;
    expect(fromTransactionRaw(raw)).toEqual(persisted);
  });

  it("round-trips a generic send that is not prepared yet", () => {
    const transaction: GenericTransaction = {
      family: "filecoin",
      mode: "send",
      amount: new BigNumber(0),
      recipient: "",
      useAllAmount: false,
      fees: null,
    };

    expect(fromTransactionRaw(toTransactionRaw(transaction))).toEqual(transaction);
  });

  it.each([7, 0])("keeps an explicit nonce %i, which the generic signing uses as is", nonce => {
    const transaction: GenericTransaction = {
      family: "filecoin",
      mode: "send",
      amount: new BigNumber(1),
      recipient: "f1plmg3kklvmnodfboimcq5w27mnfs2hwjtas6gia",
      useAllAmount: false,
      fees: null,
      nonce: new BigNumber(nonce),
    };

    const raw = toTransactionRaw(transaction);

    expect(raw).toMatchObject({ nonce: String(nonce) });
    expect(fromTransactionRaw(raw)).toEqual(transaction);
  });

  it("keeps the legacy gas fields of a legacy transaction", () => {
    const transaction: LegacyTransaction = {
      family: "filecoin",
      amount: new BigNumber(1),
      recipient: "f1plmg3kklvmnodfboimcq5w27mnfs2hwjtas6gia",
      useAllAmount: false,
      method: 0,
      version: 0,
      nonce: 7,
      gasFeeCap: new BigNumber(101),
      gasLimit: new BigNumber(202),
      gasPremium: new BigNumber(3),
    };

    const raw = toTransactionRaw(transaction);

    expect(raw).toMatchObject({ gasFeeCap: "101", gasLimit: 202, gasPremium: "3", nonce: 7 });
    expect(fromTransactionRaw(raw)).toMatchObject({
      gasFeeCap: new BigNumber(101),
      gasLimit: new BigNumber(202),
      gasPremium: new BigNumber(3),
    });
  });
});
