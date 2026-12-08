import { act, renderHook } from "@tests/test-renderer";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { getFiatCurrencyByTicker } from "@domain/entity-currency-fiat";
import { useExtraSessionTrackingPair } from "~/actions/general";
import { useTrackUsdRates } from "./useTrackUsdRates";

const USD = getFiatCurrencyByTicker("USD");
const ETHEREUM = getCryptoCurrencyById("ethereum");
const SOLANA = getCryptoCurrencyById("solana");

function renderTracking() {
  return renderHook(() => ({
    trackUsdRates: useTrackUsdRates(),
    tracked: useExtraSessionTrackingPair(),
  }));
}

describe("useTrackUsdRates", () => {
  it("should track the USD rate of each currency for the session", () => {
    const { result } = renderTracking();

    act(() => result.current.trackUsdRates([ETHEREUM, SOLANA]));

    expect(result.current.tracked).toEqual([
      expect.objectContaining({ from: ETHEREUM, to: USD }),
      expect.objectContaining({ from: SOLANA, to: USD }),
    ]);
  });

  it("should track a currency once when asked again", () => {
    const { result } = renderTracking();

    act(() => result.current.trackUsdRates([ETHEREUM]));
    act(() => result.current.trackUsdRates([ETHEREUM]));

    expect(result.current.tracked).toHaveLength(1);
  });
});
