import { useMemo } from "react";
import { useTranslation } from "@shared/i18n";
import type {
  StakePositionExitAction,
  StakePositionNotice,
  StakePositionRate,
  StakePositionState,
} from "../types";

export type StakePositionDetailsLabels = Readonly<{
  totalRewards: string;
  currentBalance: string;
  sectionTitle: string;
  apy: string;
  status: string;
  account: string;
  validator: string;
  earnMore: string;
}>;

export type StakePositionDetailsCopy = Readonly<{
  labels: StakePositionDetailsLabels;
  state: string;
  exitAction: string | null;
  notice: string | null;
  apyBadge?: string;
}>;

type DetailsVariant = Readonly<{
  ticker: string;
  status: StakePositionState;
  exitAction: StakePositionExitAction | null;
  notice: StakePositionNotice | null;
  apy?: StakePositionRate;
}>;

export function useStakePositionDetailsCopy({
  ticker,
  status,
  exitAction,
  notice,
  apy,
}: DetailsVariant): StakePositionDetailsCopy {
  const { t } = useTranslation();
  const rate = apy?.value;
  const rateType = apy?.type;

  return useMemo(
    () => ({
      labels: {
        totalRewards: t("stakePosition.details.totalRewards"),
        currentBalance: t("stakePosition.details.currentBalance"),
        sectionTitle: t("stakePosition.details.sectionTitle"),
        apy: t("stakePosition.details.apy"),
        status: t("stakePosition.details.status"),
        account: t("stakePosition.details.account"),
        validator: t("stakePosition.details.validator"),
        earnMore: t("stakePosition.actions.earnMore"),
      },
      state: t(`stakePosition.status.${status}`),
      exitAction: exitAction === null ? null : t(`stakePosition.actions.${exitAction}`),
      notice: notice === null ? null : t(`stakePosition.notice.${notice}`, { ticker }),
      apyBadge:
        rate === undefined
          ? undefined
          : t("stakePosition.details.apyBadge", { apy: rate, type: rateType }),
    }),
    [t, ticker, status, exitAction, notice, rate, rateType],
  );
}

export type StakePositionUnavailableLabels = Readonly<{
  loading: string;
  notFoundTitle: string;
  notFoundDescription: string;
  errorTitle: string;
  errorDescription: string;
  retry: string;
  close: string;
}>;

export function useStakePositionUnavailableLabels(): StakePositionUnavailableLabels {
  const { t } = useTranslation();

  return useMemo(
    () => ({
      loading: t("stakePosition.unavailable.loading"),
      notFoundTitle: t("stakePosition.unavailable.notFoundTitle"),
      notFoundDescription: t("stakePosition.unavailable.notFoundDescription"),
      errorTitle: t("stakePosition.unavailable.errorTitle"),
      errorDescription: t("stakePosition.unavailable.errorDescription"),
      retry: t("stakePosition.unavailable.retry"),
      close: t("stakePosition.unavailable.close"),
    }),
    [t],
  );
}
