import { settingsLanguageInitialState } from "@features/platform-settings-language";
import { renderHook } from "tests/testSetup";
import { useBalanceCellViewModel } from "../useBalanceCellViewModel";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { formatCurrencyUnit } from "@ledgerhq/live-common/currencies/index";
import BigNumber from "bignumber.js";

jest.mock("@ledgerhq/live-common/currencies/index", () => ({
  ...jest.requireActual("@ledgerhq/live-common/currencies/index"),
  formatCurrencyUnit: jest.fn(),
}));

const mockedFormatCurrencyUnit = jest.mocked(formatCurrencyUnit);

const mockCurrency = getCryptoCurrencyById("bitcoin");

describe("useBalanceCellViewModel", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockedFormatCurrencyUnit.mockReturnValue("1.5 BTC");
  });

  it("should return formatted balance", () => {
    const { result } = renderHook(() => useBalanceCellViewModel(mockCurrency, 150000000), {
      initialState: {
        settings: {},
        settingsLanguage: { ...settingsLanguageInitialState, locale: "en-US" },
        settingsSecurity: { hideBalance: false },
      },
    });

    expect(result.current.formattedBalance).toBe("1.5 BTC");
  });

  it("should call formatCurrencyUnit with locale and discreet mode", () => {
    renderHook(() => useBalanceCellViewModel(mockCurrency, 150000000), {
      initialState: {
        settings: {},
        settingsLanguage: { ...settingsLanguageInitialState, locale: "en-US" },
        settingsSecurity: { hideBalance: false },
      },
    });

    expect(mockedFormatCurrencyUnit).toHaveBeenCalledWith(
      mockCurrency.units[0],
      new BigNumber(150000000),
      expect.objectContaining({ showCode: true, locale: "en-US", discreet: false }),
    );
  });

  it("should pass discreet mode to formatCurrencyUnit when enabled", () => {
    mockedFormatCurrencyUnit.mockReturnValue("***");

    const { result } = renderHook(() => useBalanceCellViewModel(mockCurrency, 150000000), {
      initialState: {
        settings: {},
        settingsLanguage: { ...settingsLanguageInitialState, locale: "fr-FR" },
        settingsSecurity: { hideBalance: true },
      },
    });

    expect(mockedFormatCurrencyUnit).toHaveBeenCalledWith(
      mockCurrency.units[0],
      new BigNumber(150000000),
      expect.objectContaining({ showCode: true, locale: "fr-FR", discreet: true }),
    );
    expect(result.current.formattedBalance).toBe("***");
  });

  it("should forward alwaysShowSign option", () => {
    renderHook(() => useBalanceCellViewModel(mockCurrency, 150000000, { alwaysShowSign: true }), {
      initialState: {
        settings: {},
        settingsLanguage: { ...settingsLanguageInitialState, locale: "en-US" },
        settingsSecurity: { hideBalance: false },
      },
    });

    expect(mockedFormatCurrencyUnit).toHaveBeenCalledWith(
      mockCurrency.units[0],
      new BigNumber(150000000),
      expect.objectContaining({ showCode: true, alwaysShowSign: true }),
    );
  });

  it("should accept BigNumber balance", () => {
    const bn = new BigNumber(150000000);
    renderHook(() => useBalanceCellViewModel(mockCurrency, bn), {
      initialState: {
        settings: {},
        settingsLanguage: { ...settingsLanguageInitialState, locale: "en-US" },
        settingsSecurity: { hideBalance: false },
      },
    });

    expect(mockedFormatCurrencyUnit).toHaveBeenCalledWith(
      mockCurrency.units[0],
      bn,
      expect.objectContaining({ showCode: true }),
    );
  });
});
