import BigNumber from "bignumber.js";
import cryptoFactory from "@ledgerhq/wallet-btc/crypto/factory";
import type { TransactionInfo } from "@ledgerhq/wallet-btc/types";
import type { Account } from "@ledgerhq/types-live";
import { getFeesFromBuiltTransaction } from "../../getFeesForTransaction";
import type { Transaction } from "../../types";

const crypto = cryptoFactory("bitcoin");

jest.mock("../../getWalletAccount", () => ({
  getWalletAccount: () => ({ xpub: { crypto, derivationMode: "Native SegWit" } }),
}));

const RECIPIENT = "bc1qar0srrr7xfkvy5l643lydnw9re59gtzzwf5mdq";
const CHANGE = "bc1qw508d6qejxtdg4y5r3zarvary0c5xw7kv8f3t4";

const account = { currency: { id: "bitcoin" } } as Account;
const transaction = { family: "bitcoin", rbf: true } as Transaction;

const output = (address: string, value: number, isChange: boolean) => ({
  script: crypto.toOutputScript(address),
  value: new BigNumber(value),
  address,
  isChange,
});

const builtTx = (outputs: TransactionInfo["outputs"], fee: number): TransactionInfo =>
  ({
    inputs: [{ address: CHANGE, value: 510, output_hash: "aa".repeat(32), output_index: 0 }],
    outputs,
    fee,
    associatedDerivations: [[1, 0]],
    changeAddress: { address: CHANGE, account: 1, index: 0 },
  }) as unknown as TransactionInfo;

describe("getFeesFromBuiltTransaction", () => {
  it("sizes a send-max without a change output it does not have", () => {
    const { txSize, fees } = getFeesFromBuiltTransaction(
      account,
      transaction,
      builtTx([output(RECIPIENT, 400, false)], 110),
    );

    expect(fees).toEqual(new BigNumber(110));
    expect(txSize).toBe(110);
  });

  it("counts the change output of a send that has one", () => {
    const { txSize } = getFeesFromBuiltTransaction(
      account,
      transaction,
      builtTx([output(RECIPIENT, 300, false), output(CHANGE, 69, true)], 141),
    );

    expect(txSize).toBe(141);
  });
});
