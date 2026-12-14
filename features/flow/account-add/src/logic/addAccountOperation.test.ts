import { mockCryptoCurrency } from "@domain/entity-currency-crypto/schema.mock";
import { ADD_ACCOUNT_OPERATION, addAccountStartAttributes } from "./addAccountOperation";

const bitcoin = mockCryptoCurrency();

describe("the add account operation", () => {
  it("keeps the name both apps already record", () => {
    expect(ADD_ACCOUNT_OPERATION).toBe("add_account");
  });

  it("reports the caller's flow on both the desktop and the mobile attribute", () => {
    const attributes = addAccountStartAttributes({
      currency: bitcoin,
      sourceFlow: "swap",
      device: { modelId: "nanoX", transport: "ble", inline: false },
      attempt: 2,
    });

    expect(attributes).toMatchObject({
      currency_id: "bitcoin",
      currency_family: "bitcoin",
      is_token: false,
      device_model_id: "nanoX",
      transport: "ble",
      inline: false,
      source: "swap",
      context: "swap",
      attempt: 2,
    });
    expect(attributes.source).not.toBe(ADD_ACCOUNT_OPERATION);
  });

  it("marks a token when the app says the asset is one", () => {
    expect(
      addAccountStartAttributes({
        currency: bitcoin,
        sourceFlow: "add_account",
        isToken: true,
        attempt: 1,
      }).is_token,
    ).toBe(true);
  });
});
