import { Linking, NativeModules } from "react-native";
import { renderHook } from "@testing-library/react-native";
import type { WidgetSyncPhase } from "../core/types";
import {
  isBalanceRefreshLink,
  toSyncedBalance,
  useBalanceWidgetSync,
} from "./useBalanceWidgetSync";

let mockBalanceEnabled = true;

jest.mock("@features/platform-feature-flags", () => ({
  useFeature: () => ({ enabled: true, params: { balance: mockBalanceEnabled } }),
}));

const updateBalance = jest.fn();
const portfolio = {
  balanceHistory: [
    { date: new Date(0), value: 100_000 },
    { date: new Date(1), value: 125_893 },
  ],
  countervalueChange: { value: 25_893, percentage: 0.25893 },
};
const usd = { ticker: "USD", isCrypto: false, fractionDigits: 2 };

const sent = () => updateBalance.mock.calls.map(([json]) => JSON.parse(json));

type TestPortfolio = typeof portfolio;

const withBalance = (value: number): TestPortfolio => ({
  ...portfolio,
  balanceHistory: [...portfolio.balanceHistory.slice(0, -1), { date: new Date(1), value }],
});

const renderSync = (
  syncPhase: WidgetSyncPhase,
  hideBalance = false,
  triggerRefresh = jest.fn(),
) => {
  let phase = syncPhase;
  let current = portfolio;
  let priced = true;
  const view = renderHook(() =>
    useBalanceWidgetSync({
      portfolio: current,
      syncPhase: phase,
      triggerRefresh,
      currency: usd,
      locale: "en-US",
      hideBalance,
      hasAccounts: true,
      balanceAvailable: priced,
    }),
  );
  return {
    moveTo: (next: WidgetSyncPhase, nextPortfolio: TestPortfolio = current, isPriced = true) => {
      phase = next;
      current = nextPortfolio;
      priced = isPriced;
      view.rerender(undefined);
    },
  };
};

describe("BalanceWidgetSync", () => {
  beforeEach(() => {
    mockBalanceEnabled = true;
    let now = 1_000;
    jest.spyOn(Date, "now").mockImplementation(() => (now += 1_000));
    updateBalance.mockReset();
    NativeModules.WidgetsModule = { updateBalance };
    Linking.addEventListener = jest.fn().mockReturnValue({ remove: jest.fn() });
  });

  afterEach(() => {
    delete NativeModules.WidgetsModule;
    jest.restoreAllMocks();
  });

  it("converts the portfolio to major units with the 1D ratio and chart", () => {
    expect(toSyncedBalance(portfolio, usd, 42)).toEqual({
      ...usd,
      balance: 1_258.93,
      changeRatio: 0.25893,
      points: [1_000, 1_258.93],
      updatedAt: 42,
    });
    expect(
      toSyncedBalance({ balanceHistory: [], countervalueChange: { percentage: null } }, usd, 1),
    ).toMatchObject({ balance: 0, changeRatio: null, points: [] });
  });

  it("sends no balance data when the Balance widget is turned off", () => {
    mockBalanceEnabled = false;
    renderSync("synced");

    expect(sent()).toEqual([
      expect.objectContaining({ enabled: false, balance: 0, points: [], changeRatio: null }),
    ]);
  });

  it("marks only completed syncs as confirmed, with the accounts presence", () => {
    const { moveTo } = renderSync("synced");
    moveTo("syncing");
    moveTo("failed");

    expect(sent().map(update => update.confirmed)).toEqual([true, false, false]);
    expect(sent().every(update => update.hasAccounts)).toBe(true);
  });

  it("keeps the last balance while the wallet cannot price it", () => {
    const { moveTo } = renderSync("synced");
    moveTo("synced", withBalance(0), false);

    expect(sent().every(update => update.balance === 1_258.93)).toBe(true);
  });

  it("sends nothing before the first completed sync", () => {
    renderSync("syncing");
    expect(updateBalance).not.toHaveBeenCalled();
  });

  it("sends the synced balance with the hide balance setting", () => {
    const { moveTo } = renderSync("syncing", true);
    moveTo("synced");

    expect(sent()).toEqual([
      expect.objectContaining({
        enabled: true,
        balance: 1_258.93,
        ticker: "USD",
        fractionDigits: 2,
        discreet: true,
      }),
    ]);
  });

  it("keeps the last update time when a failed sync changes nothing", () => {
    const { moveTo } = renderSync("synced");
    moveTo("syncing");
    moveTo("failed");

    const updates = sent();
    expect(new Set(updates.map(update => update.updatedAt)).size).toBe(1);
  });

  it("sends the new balance when a sync fails on some accounts only", () => {
    const { moveTo } = renderSync("synced");
    moveTo("syncing");
    moveTo("failed", withBalance(130_000));

    const [first, ...rest] = sent();
    const last = rest.at(-1);
    expect(last).toMatchObject({ balance: 1_300 });
    expect(last.updatedAt).toBeGreaterThan(first.updatedAt);
  });

  it("sends the balance after a first sync that failed", () => {
    const { moveTo } = renderSync("syncing");
    moveTo("failed");

    expect(sent()).toEqual([expect.objectContaining({ balance: 1_258.93 })]);
  });

  it("refreshes the wallet when the widget refresh button opens the app", () => {
    const listeners: Array<(event: { url: string }) => void> = [];
    jest.mocked(Linking.addEventListener).mockImplementation((_, listener) => {
      listeners.push(listener);
      return { remove: jest.fn() } as never;
    });
    const triggerRefresh = jest.fn();
    renderSync("synced", false, triggerRefresh);

    listeners.forEach(listener =>
      listener({ url: "ledgerwallet://market/bitcoin?ajs_prop_source=widget" }),
    );
    expect(triggerRefresh).not.toHaveBeenCalled();

    const refresh = encodeURIComponent(
      JSON.stringify({ action: "refresh", size: "small", widget: "balance" }),
    );
    listeners.forEach(listener =>
      listener({ url: `ledgerwallet://portfolio?ajs_prop_track_data=${refresh}` }),
    );
    expect(triggerRefresh).toHaveBeenCalledTimes(1);
  });

  it("recognises only portfolio refresh links", () => {
    expect(isBalanceRefreshLink("ledgerwallet://portfolio?x=%22action%22%3A%22refresh%22")).toBe(
      true,
    );
    expect(isBalanceRefreshLink("ledgerwallet://portfolio?x=%22action%22%3A%22open%22")).toBe(
      false,
    );
    expect(isBalanceRefreshLink("ledgerwallet://portfolio?x=%E0%A4%A")).toBe(false);
  });
});
