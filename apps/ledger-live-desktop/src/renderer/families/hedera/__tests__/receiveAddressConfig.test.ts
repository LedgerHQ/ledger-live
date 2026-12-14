import { mockReceiveFamilyConfigInput } from "@features/flow-receive/types.mock";
import type { HederaAccount } from "@ledgerhq/live-common/families/hedera/types";
import { makeHederaAccount } from "../__mocks__/account.mock";
import { receiveAddressConfig } from "../receiveAddressConfig";

const HTS_TOKEN_ID = "hedera/hts/usdc_0.0.456858";

const hederaInput = (
  legacyAccount?: HederaAccount,
  asset: { id: string; type: "CryptoCurrency" | "TokenCurrency" } = {
    id: "hedera",
    type: "CryptoCurrency",
  },
) => mockReceiveFamilyConfigInput<HederaAccount>({ asset, legacyAccount });

describe("hedera receiveAddressConfig", () => {
  it("should show the association notice when receiving HBAR without automatic association", () => {
    const account = makeHederaAccount({ isAutoTokenAssociationEnabled: false });

    expect(receiveAddressConfig(hederaInput(account))).toEqual({
      activationMethod: "association",
      notices: ["hederaTokenAssociation"],
    });
  });

  it("should not show the association notice when automatic association is enabled", () => {
    const account = makeHederaAccount({ isAutoTokenAssociationEnabled: true });

    expect(receiveAddressConfig(hederaInput(account))).toEqual({ activationMethod: "association" });
  });

  it("should not show the association notice when receiving a token", () => {
    const account = makeHederaAccount();

    expect(
      receiveAddressConfig(hederaInput(account, { id: HTS_TOKEN_ID, type: "TokenCurrency" })),
    ).toEqual({ activationMethod: "association" });
  });

  it("should not show the association notice without the legacy account", () => {
    expect(receiveAddressConfig(hederaInput())).toEqual({ activationMethod: "association" });
  });
});
