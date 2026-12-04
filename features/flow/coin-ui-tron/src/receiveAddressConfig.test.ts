import { mockAccountStatus } from "@domain/entity-account-status/schema.mock";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { mockTokenCurrency } from "@domain/entity-currency-token/schema.mock";
import { receiveAddressConfig } from "./receiveAddressConfig";

const tron = getCryptoCurrencyById("tron");

const input = (
  used: boolean | undefined,
  asset: Parameters<typeof receiveAddressConfig>[0]["asset"] = tron,
) => ({
  asset,
  featureFlags: {},
  accountStatus: used === undefined ? undefined : mockAccountStatus({ used }),
});

describe("tron receiveAddressConfig", () => {
  it("shows the inactive account notice when the account was never used", () => {
    expect(receiveAddressConfig(input(false))).toEqual({ notices: ["tronInactiveAccount"] });
  });

  it("shows the inactive account notice when receiving a token on an account never used", () => {
    expect(receiveAddressConfig(input(false, mockTokenCurrency()))).toEqual({
      notices: ["tronInactiveAccount"],
    });
  });

  it("shows no notice when the account was used", () => {
    expect(receiveAddressConfig(input(true))).toEqual({});
  });

  it("shows no notice before the account status is read", () => {
    expect(receiveAddressConfig(input(undefined))).toEqual({});
  });
});
