import { useEffect, useMemo, useRef } from "react";
import { Linking } from "react-native";
import { useFeature } from "@features/platform-feature-flags";
import type { WidgetCurrency, WidgetPortfolio, WidgetSyncPhase } from "../core/types";
import { getWidgetsModule } from "../core/widgetsModule";

type SyncedBalance = Readonly<{
  balance: number;
  changeRatio: number | null;
  points: number[];
  ticker: string;
  isCrypto: boolean;
  fractionDigits: number;
  updatedAt: number;
}>;

const BALANCE_REFRESH_LINK = /^ledgerwallet:\/\/portfolio\b.*"action":"refresh"/;

export function toSyncedBalance(
  portfolio: WidgetPortfolio,
  currency: WidgetCurrency,
  updatedAt: number,
): SyncedBalance {
  const divider = 10 ** currency.fractionDigits;
  const points = portfolio.balanceHistory.map(({ value }) => value / divider);
  return {
    ...currency,
    balance: points.at(-1) ?? 0,
    changeRatio: portfolio.countervalueChange.percentage ?? null,
    points,
    updatedAt,
  };
}

function isSameBalance(a: SyncedBalance, b: SyncedBalance): boolean {
  return (
    a.balance === b.balance &&
    a.changeRatio === b.changeRatio &&
    a.ticker === b.ticker &&
    a.isCrypto === b.isCrypto &&
    a.fractionDigits === b.fractionDigits &&
    a.points.length === b.points.length &&
    a.points.every((point, index) => point === b.points[index])
  );
}

export function isBalanceRefreshLink(url: string): boolean {
  try {
    return BALANCE_REFRESH_LINK.test(decodeURIComponent(url));
  } catch {
    return false;
  }
}

export type BalanceWidgetSyncInput = Readonly<{
  portfolio: WidgetPortfolio;
  syncPhase: WidgetSyncPhase;
  triggerRefresh: () => void;
  currency: WidgetCurrency;
  locale: string;
  hideBalance: boolean;
}>;

export function useBalanceWidgetSync({
  portfolio,
  syncPhase,
  triggerRefresh,
  currency,
  locale,
  hideBalance: discreet,
}: BalanceWidgetSyncInput) {
  const flag = useFeature("widgets");
  const enabled = flag?.enabled === true && flag.params?.balance !== false;
  const lastSynced = useRef<{ source: unknown; balance: SyncedBalance } | null>(null);
  const previousPhase = useRef<WidgetSyncPhase | null>(null);

  const { ticker, isCrypto, fractionDigits } = currency;
  const current = useMemo(
    () => ({ portfolio, ticker, isCrypto, fractionDigits }),
    [portfolio, ticker, isCrypto, fractionDigits],
  );

  useEffect(() => {
    const settled = syncPhase !== "syncing";
    const justSettled = settled && previousPhase.current !== syncPhase;
    const changedWhileSettled = settled && lastSynced.current?.source !== current;
    previousPhase.current = syncPhase;
    if (justSettled || changedWhileSettled) {
      const { portfolio: syncedPortfolio, ...syncedCurrency } = current;
      const next = toSyncedBalance(syncedPortfolio, syncedCurrency, Date.now());
      const previous = lastSynced.current?.balance;
      const keepPreviousTime =
        syncPhase === "failed" && previous !== undefined && isSameBalance(previous, next);
      lastSynced.current = { source: current, balance: keepPreviousTime ? previous : next };
    }
    const module = getWidgetsModule();
    if (!module || !lastSynced.current) return;
    module.updateBalance(
      JSON.stringify({ ...lastSynced.current.balance, enabled, discreet, locale }),
    );
  }, [syncPhase, current, enabled, discreet, locale]);

  useEffect(() => {
    const subscription = Linking.addEventListener("url", ({ url }) => {
      if (isBalanceRefreshLink(url)) triggerRefresh();
    });
    return () => subscription.remove();
  }, [triggerRefresh]);
}
