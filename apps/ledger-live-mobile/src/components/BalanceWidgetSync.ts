import { useEffect, useMemo, useRef } from "react";
import { Linking, NativeModules } from "react-native";
import type { Portfolio } from "@ledgerhq/types-live";
import type { SyncPhase } from "@ledgerhq/live-common/bridge/react/index";
import { useFeature } from "@features/platform-feature-flags";
import { useSelector } from "~/context/hooks";
import {
  counterValueCurrencySelector,
  discreetModeSelector,
  localeSelector,
} from "~/reducers/settings";

type BalanceWidgetModule = Readonly<{ updateBalance: (snapshot: string) => void }>;

type SyncedBalance = Readonly<{
  balance: number;
  changeRatio: number | null;
  points: number[];
  ticker: string;
  isCrypto: boolean;
  fractionDigits: number;
  updatedAt: number;
}>;

type Currency = Readonly<{ ticker: string; isCrypto: boolean; fractionDigits: number }>;

const BALANCE_REFRESH_LINK = /^ledgerwallet:\/\/portfolio\b.*"action":"refresh"/;

export function toSyncedBalance(
  portfolio: Pick<Portfolio, "balanceHistory" | "countervalueChange">,
  currency: Currency,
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

export function useBalanceWidgetSync({
  portfolio,
  syncPhase,
  triggerRefresh,
}: Readonly<{
  portfolio: Pick<Portfolio, "balanceHistory" | "countervalueChange">;
  syncPhase: SyncPhase;
  triggerRefresh: () => void;
}>) {
  const flag = useFeature("widgets");
  const currency = useSelector(counterValueCurrencySelector);
  const locale = useSelector(localeSelector);
  const discreet = useSelector(discreetModeSelector);
  const enabled = flag?.enabled === true && flag.params?.balance !== false;
  const lastSynced = useRef<{ source: unknown; balance: SyncedBalance } | null>(null);
  const previousPhase = useRef<SyncPhase | null>(null);

  const ticker = currency.ticker;
  const isCrypto = currency.type === "CryptoCurrency";
  const fractionDigits = currency.units[0].magnitude;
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
      const { portfolio, ...currency } = current;
      const next = toSyncedBalance(portfolio, currency, Date.now());
      const previous = lastSynced.current?.balance;
      const keepPreviousTime =
        syncPhase === "failed" && previous !== undefined && isSameBalance(previous, next);
      lastSynced.current = { source: current, balance: keepPreviousTime ? previous : next };
    }
    const module: BalanceWidgetModule | undefined = NativeModules.MarketWidgetSettingsModule;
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
