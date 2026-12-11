import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { renderHook, withFlagOverrides } from "@tests/test-renderer";
import { useIsAddAccountOnExecutor } from "./useIsAddAccountOnExecutor";

const bitcoin = getCryptoCurrencyById("bitcoin");
const aleo = getCryptoCurrencyById("aleo");

const flag = (enabledCurrencyIds: string[], enabled = true) =>
  withFlagOverrides({ addAccountDeviceIntent: { enabled, params: { enabledCurrencyIds } } });

function isOnExecutor(overrideInitialState: Parameters<typeof withFlagOverrides>[1]) {
  const { result } = renderHook(() => useIsAddAccountOnExecutor(), { overrideInitialState });
  return result.current;
}

describe("useIsAddAccountOnExecutor", () => {
  it("accepts a listed currency while the flag is on", () => {
    expect(isOnExecutor(flag(["bitcoin"]))(bitcoin)).toBe(true);
  });

  it("refuses a currency that is not listed", () => {
    expect(isOnExecutor(flag(["ethereum"]))(bitcoin)).toBe(false);
  });

  it("refuses everything while the flag is off", () => {
    expect(isOnExecutor(flag(["bitcoin"], false))(bitcoin)).toBe(false);
  });

  it("refuses a currency with its own add account flow, even when listed", () => {
    expect(isOnExecutor(flag(["aleo"]))(aleo)).toBe(false);
  });
});
