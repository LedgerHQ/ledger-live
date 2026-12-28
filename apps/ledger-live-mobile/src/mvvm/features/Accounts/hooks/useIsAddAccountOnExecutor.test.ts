import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { renderHook, withFlagOverrides } from "@tests/test-renderer";
import { useIsAddAccountOnExecutor } from "./useIsAddAccountOnExecutor";

const bitcoin = getCryptoCurrencyById("bitcoin");
const aleo = getCryptoCurrencyById("aleo");
const canton = getCryptoCurrencyById("canton_network");
const concordium = getCryptoCurrencyById("concordium");
const hedera = getCryptoCurrencyById("hedera");

const flag = (excludedCurrencyIds: string[], enabled = true) =>
  withFlagOverrides({ addAccountDeviceIntent: { enabled, params: { excludedCurrencyIds } } });

function isOnExecutor(overrideInitialState: Parameters<typeof withFlagOverrides>[1]) {
  const { result } = renderHook(() => useIsAddAccountOnExecutor(), { overrideInitialState });
  return result.current;
}

describe("useIsAddAccountOnExecutor", () => {
  it("accepts a currency that is not excluded while the flag is on", () => {
    expect(isOnExecutor(flag([]))(bitcoin)).toBe(true);
  });

  it("refuses an excluded currency", () => {
    expect(isOnExecutor(flag(["bitcoin"]))(bitcoin)).toBe(false);
  });

  it("accepts a currency when only other currencies are excluded", () => {
    expect(isOnExecutor(flag(["ethereum"]))(bitcoin)).toBe(true);
  });

  it("refuses everything while the flag is off", () => {
    expect(isOnExecutor(flag([], false))(bitcoin)).toBe(false);
  });

  it.each([
    ["aleo", aleo],
    ["canton_network", canton],
  ])("runs %s on the executor when its family flow opts in", (_, currency) => {
    expect(isOnExecutor(flag([]))(currency)).toBe(true);
  });

  it.each([
    ["concordium", concordium],
    ["hedera", hedera],
  ])("keeps %s on its own add account flow, even when it is not excluded", (_, currency) => {
    expect(isOnExecutor(flag([]))(currency)).toBe(false);
  });
});
