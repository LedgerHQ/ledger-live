import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { mockReceiveFamilyConfigInput } from "@features/flow-receive/types.mock";
import { genAccount } from "@ledgerhq/ledger-wallet-framework/mocks/account";
import type { Account } from "@ledgerhq/types-live";
import receiveAddressConfig from "../ReceiveAddressConfig";

const HTS_TOKEN_ID = "hedera/hts/usdc_0.0.456858";

const hederaAccount = (isAutoTokenAssociationEnabled: boolean): Account =>
  ({
    ...genAccount("hedera-receive", { currency: getCryptoCurrencyById("hedera") }),
    hederaResources: { isAutoTokenAssociationEnabled },
  }) as unknown as Account;

const hederaInput = (
  legacyAccount?: Account,
  asset: { id: string; type: "CryptoCurrency" | "TokenCurrency" } = {
    id: "hedera",
    type: "CryptoCurrency",
  },
) => mockReceiveFamilyConfigInput<Account>({ asset, legacyAccount });

describe("hedera ReceiveAddressConfig", () => {
  it("should show the association notice when receiving HBAR without automatic association", () => {
    expect(receiveAddressConfig(hederaInput(hederaAccount(false)))).toEqual({
      activationMethod: "association",
      notices: ["hederaTokenAssociation"],
    });
  });

  it("should not show the association notice when automatic association is enabled", () => {
    expect(receiveAddressConfig(hederaInput(hederaAccount(true)))).toEqual({
      activationMethod: "association",
    });
  });

  it("should not show the association notice when receiving a token", () => {
    expect(
      receiveAddressConfig(
        hederaInput(hederaAccount(false), { id: HTS_TOKEN_ID, type: "TokenCurrency" }),
      ),
    ).toEqual({ activationMethod: "association" });
  });

  it("should not show the association notice without the legacy account", () => {
    expect(receiveAddressConfig(hederaInput())).toEqual({ activationMethod: "association" });
  });
});
