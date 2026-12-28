import React, { type ReactNode } from "react";
import { act, renderHook } from "@testing-library/react";
import { track } from "@shared/analytics";
import { SettingsPortProvider } from "@features/flow-settings";
import {
  BITCOIN,
  STELLAR,
  createFakeAssetManagementPort,
} from "./__tests__/fakeAssetManagementPort";
import { I18nWrapper } from "./__tests__/i18nWrapper";
import { useAssetSettingsViewModel } from "./useAssetSettingsViewModel";

jest.mock("@shared/analytics", () => ({ track: jest.fn() }));

const ASSET_MANAGEMENT_PAGE = "Page Settings Asset Management";

function renderAssetSettings() {
  const fake = createFakeAssetManagementPort(undefined, undefined, {
    cryptoAssets: [BITCOIN, STELLAR],
  });
  const hook = renderHook(() => useAssetSettingsViewModel(), {
    wrapper: ({ children }: { children: ReactNode }) => (
      <I18nWrapper>
        <SettingsPortProvider value={fake.port}>{children}</SettingsPortProvider>
      </I18nWrapper>
    ),
  });
  return { ...fake, ...hook };
}

beforeEach(() => jest.mocked(track).mockClear());

describe("useAssetSettingsViewModel", () => {
  it("lists the user's assets with no asset picked", () => {
    const { result } = renderAssetSettings();

    expect(result.current.assets.map(({ id }) => id)).toEqual(["bitcoin", "stellar"]);
    expect(result.current.selected).toBeUndefined();
    expect(result.current.draft).toBeUndefined();
    expect(result.current.canConfirm).toBe(false);
  });

  it("starts the draft from the saved settings of the asset picked", () => {
    const { result } = renderAssetSettings();

    act(() => result.current.onSelectAsset("bitcoin"));

    expect(result.current.selected?.id).toBe("bitcoin");
    expect(result.current.draft).toEqual({ confirmations: "2", unitId: "8" });
    expect(result.current.confirmationsRange).toEqual({ min: 1, max: 6 });
    expect(result.current.canConfirm).toBe(true);
  });

  it.each([
    ["empty", ""],
    ["a decimal", "1.5"],
    ["a negative", "-1"],
    ["below the minimum", "0"],
    ["above the maximum", "7"],
  ])("refuses to confirm %s confirmations", (_, typed) => {
    const { result, setConfirmations } = renderAssetSettings();
    act(() => result.current.onSelectAsset("bitcoin"));

    act(() => result.current.onDraftChange({ confirmations: typed, unitId: "8" }));

    expect(result.current.hasInvalidConfirmations).toBe(true);
    expect(result.current.canConfirm).toBe(false);
    act(() => result.current.onConfirm());
    expect(setConfirmations).not.toHaveBeenCalled();
    expect(result.current.selected?.id).toBe("bitcoin");
  });

  it("keeps the confirmations typed when the unit is picked after them", () => {
    const { result, setConfirmations, setUnit } = renderAssetSettings();
    act(() => result.current.onSelectAsset("bitcoin"));

    act(() => result.current.onDraftChange({ confirmations: "3" }));
    act(() => result.current.onDraftChange({ unitId: "0" }));
    act(() => result.current.onConfirm());

    expect(setConfirmations.mock.calls).toEqual([["bitcoin", 3]]);
    expect(setUnit.mock.calls).toEqual([["bitcoin", "0"]]);
  });

  it("saves a new number of confirmations and tracks it, then goes back to the list", () => {
    const { result, setConfirmations, setUnit } = renderAssetSettings();
    act(() => result.current.onSelectAsset("bitcoin"));
    act(() => result.current.onDraftChange({ confirmations: "3", unitId: "8" }));

    act(() => result.current.onConfirm());

    expect(setConfirmations.mock.calls).toEqual([["bitcoin", 3]]);
    expect(setUnit).not.toHaveBeenCalled();
    expect(jest.mocked(track).mock.calls).toEqual([
      [
        "setting_changed",
        {
          setting: "number of confirmations",
          value: "3",
          previousValue: "2",
          page: ASSET_MANAGEMENT_PAGE,
        },
      ],
    ]);
    expect(result.current.selected).toBeUndefined();
  });

  it("saves a new unit and tracks it with the unit codes", () => {
    const { result, setConfirmations, setUnit } = renderAssetSettings();
    act(() => result.current.onSelectAsset("bitcoin"));
    act(() => result.current.onDraftChange({ confirmations: "2", unitId: "0" }));

    act(() => result.current.onConfirm());

    expect(setUnit.mock.calls).toEqual([["bitcoin", "0"]]);
    expect(setConfirmations).not.toHaveBeenCalled();
    expect(jest.mocked(track).mock.calls).toEqual([
      [
        "setting_changed",
        { setting: "unit", value: "sat", previousValue: "BTC", page: ASSET_MANAGEMENT_PAGE },
      ],
    ]);
  });

  it("saves nothing and tracks nothing when the draft matches the saved settings", () => {
    const { result, setConfirmations, setUnit } = renderAssetSettings();
    act(() => result.current.onSelectAsset("bitcoin"));

    act(() => result.current.onConfirm());

    expect(setConfirmations).not.toHaveBeenCalled();
    expect(setUnit).not.toHaveBeenCalled();
    expect(track).not.toHaveBeenCalled();
  });

  it("saves only the unit of an asset without confirmations", () => {
    const { result, setConfirmations, setUnit } = renderAssetSettings();
    act(() => result.current.onSelectAsset("stellar"));
    expect(result.current.confirmationsRange).toBeUndefined();
    expect(result.current.canConfirm).toBe(true);

    act(() => result.current.onDraftChange({ confirmations: "", unitId: "7" }));
    act(() => result.current.onConfirm());

    expect(setConfirmations).not.toHaveBeenCalled();
    expect(setUnit).not.toHaveBeenCalled();
  });

  it("drops the draft when the user goes back to the list", () => {
    const { result } = renderAssetSettings();
    act(() => result.current.onSelectAsset("bitcoin"));
    act(() => result.current.onDraftChange({ confirmations: "5", unitId: "0" }));

    act(() => result.current.onDeselect());
    act(() => result.current.onSelectAsset("bitcoin"));

    expect(result.current.draft).toEqual({ confirmations: "2", unitId: "8" });
  });
});
