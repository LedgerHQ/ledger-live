import { FILECOIN_DUMMY_ADDRESS } from "@ledgerhq/coin-filecoin/constants";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { genAccount } from "@ledgerhq/ledger-wallet-framework/mocks/account";
import extensions from "./bridgeExtensions";

describe("filecoin bridge extensions", () => {
  it("names the dummy address to estimate fees against", () => {
    const account = genAccount("estimation", { currency: getCryptoCurrencyById("filecoin") });

    expect(extensions.getEstimationRecipient!(account)).toBe(FILECOIN_DUMMY_ADDRESS);
  });
});
