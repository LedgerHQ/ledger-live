import { mockAccountEntry } from "@domain/entity-account/schema.mock";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { renderHook } from "tests/testSetup";
import { useLLDCoinFamily } from "~/renderer/families";
import type { AccountDetailTarget } from "../../../types";
import { useAddAssetViewModel } from "./useAddAssetViewModel";

jest.mock("~/renderer/families", () => ({ useLLDCoinFamily: jest.fn() }));
const mockUseLLDCoinFamily = jest.mocked(useLLDCoinFamily);

const targetOf = (currencyId: string): AccountDetailTarget => ({
  accountUUID: mockAccountEntry().accountUUID,
  currency: getCryptoCurrencyById(currencyId),
});
const xrpTarget = targetOf("ripple");
const stellarTarget = targetOf("stellar");

const isVisible = (target: AccountDetailTarget) =>
  renderHook(() => useAddAssetViewModel(target)).result.current.isVisible;

describe("useAddAssetViewModel", () => {
  it("shows the action when the currency has static token types", () => {
    mockUseLLDCoinFamily.mockReturnValue({ addAssetAction: jest.fn() });

    expect(isVisible(stellarTarget)).toBe(true);
  });

  it("shows the action when the family returns token types", () => {
    mockUseLLDCoinFamily.mockReturnValue({
      addAssetAction: jest.fn(),
      getTokenTypes: () => ["iou"],
    });

    expect(isVisible(xrpTarget)).toBe(true);
  });

  it("hides the action when the family returns no token types", () => {
    mockUseLLDCoinFamily.mockReturnValue({ addAssetAction: jest.fn(), getTokenTypes: () => [] });

    expect(isVisible(xrpTarget)).toBe(false);
  });

  it("hides it for a family without action", () => {
    mockUseLLDCoinFamily.mockReturnValue({});

    expect(isVisible(stellarTarget)).toBe(false);
  });
});
