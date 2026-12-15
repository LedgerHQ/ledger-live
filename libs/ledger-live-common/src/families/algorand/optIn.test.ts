import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import type { Account } from "@ledgerhq/types-live";
import BigNumber from "bignumber.js";
import type { GenericTransaction } from "../../bridge/generic-coin-framework/types";
import { transactionToIntent } from "../../bridge/generic-coin-framework/utils";
import { ASA_ID, asaToken } from "./__mocks__/asa.mock";
import { computeIntentType } from "./bridge/api";

const SENDER = "SENDER_ADDRESS";

const account = {
  id: "js:2:algorand:SENDER_ADDRESS:",
  freshAddress: SENDER,
  currency: getCryptoCurrencyById("algorand"),
} as Account;

const optInFromTheApps = {
  family: "algorand",
  mode: "optIn",
  amount: new BigNumber(0),
  recipient: SENDER,
  fees: null,
  assetId: asaToken.id,
} as unknown as GenericTransaction;

describe("an Algorand opt-in through the generic coin framework", () => {
  it("builds an opt-in intent without the asset the apps select (LIVE-36532)", () => {
    const intent = transactionToIntent(account, optInFromTheApps, computeIntentType);

    expect(intent.type).toBe("optIn");
    expect(intent.asset).toEqual({ type: "native" });
  });

  it("builds an opt-in intent for the asset the apps select through assetReference and assetOwner", () => {
    const optIn = {
      ...optInFromTheApps,
      assetReference: ASA_ID,
      assetOwner: SENDER,
    };

    const intent = transactionToIntent(account, optIn, computeIntentType);

    expect(intent.type).toBe("optIn");
    expect(intent.recipient).toBe(SENDER);
    expect(intent.asset).toEqual({
      type: "token",
      assetReference: ASA_ID,
      assetOwner: SENDER,
    });
  });
});
