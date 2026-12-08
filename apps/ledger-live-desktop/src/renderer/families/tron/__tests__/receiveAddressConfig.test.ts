import { mockAccountExistence } from "@domain/entity-account-existence/schema.mock";
import { mockReceiveFamilyConfigInput } from "@features/flow-receive/types.mock";
import { receiveAddressConfig } from "../receiveAddressConfig";

const tronInput = (used: boolean | undefined, assetId = "tron") =>
  mockReceiveFamilyConfigInput({
    asset: { id: assetId, type: assetId === "tron" ? "CryptoCurrency" : "TokenCurrency" },
    accountExistence: used === undefined ? undefined : mockAccountExistence({ used }),
  });

describe("tron receiveAddressConfig", () => {
  it("should show the inactive account notice when the account was never used", () => {
    expect(receiveAddressConfig(tronInput(false))).toEqual({
      readsAccountExistence: true,
      notices: ["tronInactiveAccount"],
    });
  });

  it("should show the inactive account notice when receiving a token on an account never used", () => {
    expect(
      receiveAddressConfig(tronInput(false, "tron/trc20/tr7nhqjekqxgtci8q8zy4pl8otszgjlj6t")),
    ).toEqual({
      readsAccountExistence: true,
      notices: ["tronInactiveAccount"],
    });
  });

  it("should not show a notice when the account was used", () => {
    expect(receiveAddressConfig(tronInput(true))).toEqual({ readsAccountExistence: true });
  });

  it("should not show a notice before the account existence is read", () => {
    expect(receiveAddressConfig(tronInput(undefined))).toEqual({ readsAccountExistence: true });
  });
});
