import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { renderHook, withFlagOverrides } from "tests/testSetup";
import { useIsAddAccountOnExecutor } from "./useIsAddAccountOnExecutor";

type FlagOptions = {
  enabled?: boolean;
  excludedCurrencyIds?: string[];
  legacyAddAccountOnly?: boolean;
};

function isOnExecutor(
  currencyId: string,
  { enabled = true, excludedCurrencyIds = [], legacyAddAccountOnly = false }: FlagOptions = {},
) {
  const currency = getCryptoCurrencyById(currencyId);
  const { result } = renderHook(() => useIsAddAccountOnExecutor(currency, legacyAddAccountOnly), {
    initialState: withFlagOverrides({
      addAccountDeviceIntent: { enabled, params: { excludedCurrencyIds } },
    }),
  });
  return result.current;
}

describe("useIsAddAccountOnExecutor", () => {
  it("runs a currency that is not excluded on the executor", () => {
    expect(isOnExecutor("bitcoin")).toBe(true);
  });

  it("keeps a currency on the legacy flow when the flag is off", () => {
    expect(isOnExecutor("bitcoin", { enabled: false })).toBe(false);
  });

  it("keeps an excluded currency on the legacy flow", () => {
    expect(isOnExecutor("bitcoin", { excludedCurrencyIds: ["bitcoin"] })).toBe(false);
  });

  it("keeps a legacy-only family on the legacy flow even when it is not excluded", () => {
    expect(isOnExecutor("concordium", { legacyAddAccountOnly: true })).toBe(false);
  });
});
