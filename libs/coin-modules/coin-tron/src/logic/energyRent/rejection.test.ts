import { EnergyRentInsufficientBalance, TronifyApiError } from "../../types/errors";
import { tronifyPayAsset } from "../constants";
import { classifyRentOrderError } from "./rejection";

describe("classifyRentOrderError", () => {
  it("names a USDT balance short of the transfer plus the rent", () => {
    expect(classifyRentOrderError(new EnergyRentInsufficientBalance())).toEqual({
      reason: "insufficientBalance",
    });
  });

  it("names a short balance from an error that lost its class across a process boundary", () => {
    const rebuilt = Object.assign(new Error("x"), { name: "EnergyRentInsufficientBalance" });

    expect(classifyRentOrderError(rebuilt)).toEqual({ reason: "insufficientBalance" });
  });

  it("offers the price of an order above the approved ceiling, rounded up to a base unit", () => {
    const error = new TronifyApiError("too dear", {
      rule: "ceiling",
      payCoinAmt: "3.5000001",
      payCoinCode: "USDT",
    });

    expect(classifyRentOrderError(error)).toEqual({
      reason: "priceAboveApproved",
      offered: { asset: tronifyPayAsset("USDT"), amount: 3_500_001n },
    });
  });

  it("offers the price of a dearer TRX order in sun, against the native asset", () => {
    const error = new TronifyApiError("too dear", {
      rule: "ceiling",
      payCoinAmt: "4.5",
      payCoinCode: "TRX",
    });

    expect(classifyRentOrderError(error)).toEqual({
      reason: "priceAboveApproved",
      offered: {
        asset: { type: "native", unit: { name: "TRX", code: "TRX", magnitude: 6 } },
        amount: 4_500_000n,
      },
    });
  });

  it.each([
    [
      "a ceiling rejection without a price",
      new TronifyApiError("x", { rule: "ceiling", payCoinCode: "USDT" }),
    ],
    [
      "a ceiling rejection with an unusable price",
      new TronifyApiError("x", { rule: "ceiling", payCoinAmt: "NaN", payCoinCode: "USDT" }),
    ],
    [
      "a ceiling rejection that names no coin",
      new TronifyApiError("x", { rule: "ceiling", payCoinAmt: "3.5" }),
    ],
    [
      "a ceiling rejection in an unknown coin",
      new TronifyApiError("x", { rule: "ceiling", payCoinAmt: "3.5", payCoinCode: "USDC" }),
    ],
    [
      "another rule",
      new TronifyApiError("x", { rule: "payee", payCoinAmt: "3.5", payCoinCode: "USDT" }),
    ],
    ["a failed Tronify call", new TronifyApiError("x", { resCode: 500 })],
    [
      "an error that only shares the name",
      Object.assign(new Error("x"), { name: "TronifyApiError" }),
    ],
    ["a non-error", "boom"],
  ])("leaves %s to the generic failure", (_label, error) => {
    expect(classifyRentOrderError(error)).toBeNull();
  });
});
