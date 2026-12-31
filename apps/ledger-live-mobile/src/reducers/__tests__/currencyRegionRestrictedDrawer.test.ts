import reducer, {
  INITIAL_STATE,
  closeCurrencyRegionRestrictedDrawer,
  openCurrencyRegionRestrictedDrawer,
  showCurrencyRegionCheck,
} from "../currencyRegionRestrictedDrawer";

describe("currencyRegionRestrictedDrawer reducer", () => {
  it("opens as restricted with the currency id and name", () => {
    const state = reducer(
      INITIAL_STATE,
      openCurrencyRegionRestrictedDrawer({ currencyId: "adi", currencyName: "ADI" }),
    );

    expect(state).toEqual({
      isOpen: true,
      status: "restricted",
      currencyId: "adi",
      currencyName: "ADI",
    });
  });

  it("opens without a currency id", () => {
    const state = reducer(
      INITIAL_STATE,
      openCurrencyRegionRestrictedDrawer({ currencyName: "Hyperliquid" }),
    );

    expect(state.currencyId).toBeNull();
    expect(state.currencyName).toBe("Hyperliquid");
  });

  it("shows the checking state", () => {
    const state = reducer(
      INITIAL_STATE,
      showCurrencyRegionCheck({ currencyId: "adi", currencyName: "ADI" }),
    );

    expect(state).toEqual({
      isOpen: true,
      status: "checking",
      currencyId: "adi",
      currencyName: "ADI",
    });
  });

  it("turns the checking state into the block", () => {
    const checking = reducer(
      INITIAL_STATE,
      showCurrencyRegionCheck({ currencyId: "adi", currencyName: "ADI" }),
    );

    const state = reducer(
      checking,
      openCurrencyRegionRestrictedDrawer({ currencyId: "adi", currencyName: "ADI" }),
    );

    expect(state.status).toBe("restricted");
  });

  it("resets on close", () => {
    const opened = reducer(
      INITIAL_STATE,
      showCurrencyRegionCheck({ currencyId: "adi", currencyName: "ADI" }),
    );

    expect(reducer(opened, closeCurrencyRegionRestrictedDrawer())).toEqual(INITIAL_STATE);
  });
});
