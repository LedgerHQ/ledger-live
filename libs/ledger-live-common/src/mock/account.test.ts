import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { fromLegacyAccount } from "../account/accountDescriptor";
import { genAccount } from "./account";

describe("genAccount", () => {
  it("should give a Hedera account a public key its descriptor can be keyed on", () => {
    const account = genAccount("hedera", { currency: getCryptoCurrencyById("hedera") });

    expect(account.seedIdentifier).toBe(account.xpub);
    expect(() => fromLegacyAccount(account)).not.toThrow();
  });
});
