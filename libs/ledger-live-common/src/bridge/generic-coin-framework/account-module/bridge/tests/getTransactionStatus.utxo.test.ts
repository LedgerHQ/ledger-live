import BigNumber from "bignumber.js";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { genericGetTransactionStatus } from "../getTransactionStatus";
import type { GenericTransaction } from "../../../types";

jest.mock("../../host", () => ({
  ...jest.requireActual("../../host"),
  bindAccountModule: async () => ({
    module: {
      validateIntent: async () => ({
        errors: {},
        warnings: {},
        estimatedFees: 1_200n,
        amount: 10_000n,
        totalSpent: 11_200n,
      }),
    },
    context: {},
    data: {},
  }),
}));
jest.mock("../../intent", () => ({ toAccountIntent: () => ({ type: "send" }) }));
jest.mock("../../../bridge", () => ({ getBridgeApi: async () => ({}) }));

const XPUB =
  "xpub6CUGRUonZSQ4TWtTMmzXdrXDtypWKiKrhko4egpiMZbpiaQL2jkwSB1icqYh2cfDfVxdx4df189oLKnC5fSwqPfgyP3hooxujYzAu3fDVmz";
const transaction = {
  family: "bitcoin",
  amount: new BigNumber(10_000),
  recipient: "bc1qrecipient",
  fees: null,
  useAllAmount: false,
  mode: "send",
} as GenericTransaction;

function accountOf(currencyId: string, xpub?: string) {
  return {
    type: "Account",
    id: "account",
    currency: getCryptoCurrencyById(currencyId),
    xpub,
    freshAddress: "address",
    subAccounts: [],
    pendingOperations: [],
  } as any;
}

describe("genericGetTransactionStatus inputs", () => {
  it("gives a UTXO account the input list the coin control reads", async () => {
    const status = await genericGetTransactionStatus("bitcoin", "local")(
      accountOf("bitcoin", XPUB),
      transaction,
    );

    expect(status).toHaveProperty("txInputs", []);
  });

  it("gives the OP_RETURN data, which the device shows on its own row", async () => {
    const status = await genericGetTransactionStatus("bitcoin", "local")(
      accountOf("bitcoin", XPUB),
      { ...transaction, opReturnData: Buffer.from("hello") },
    );

    expect(status).toHaveProperty("opReturnData", "hello");
  });

  it("leaves it out for an account with no extended public key", async () => {
    const status = await genericGetTransactionStatus("stellar", "local")(accountOf("stellar"), {
      ...transaction,
      family: "stellar",
    });

    expect(status).not.toHaveProperty("txInputs");
  });
});
