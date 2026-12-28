import { mockAccountReceive } from "@domain/entity-account-receive/schema.mock";
import { mockReceiveFamilyConfigInput } from "@features/flow-receive/types.mock";
import { receiveAddressConfig } from "../receiveAddressConfig";

describe("Hedera receive notices", () => {
  it.each([
    ["CryptoCurrency", false, ["hederaTokenAssociation"]],
    ["CryptoCurrency", true, undefined],
    ["CryptoCurrency", undefined, undefined],
    ["TokenCurrency", false, undefined],
  ] as const)(
    "shows the HBAR notice only when automatic association is disabled (%s, %s)",
    (type, enabled, notices) => {
      const input = mockReceiveFamilyConfigInput({
        asset: { id: type === "CryptoCurrency" ? "hedera" : "hedera/hts/usdc_0.0.456858", type },
        receive:
          enabled === undefined
            ? undefined
            : { ...mockAccountReceive(), isAutoTokenAssociationEnabled: enabled },
      });
      const config = receiveAddressConfig(input);
      expect(config.activationMethod).toBe("association");
      expect(config.notices).toEqual(notices);
    },
  );
});
