import { useCallback } from "react";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import type { AccountDelegationsProps } from "@features/flow-account-detail-delegations";
import { useCoinUIHost, type CoinUIAccountProps } from "@features/platform-coin-ui";
import { useTranslation } from "@shared/i18n";
import { useLocalizedUrl, useOpenLink } from "@shared/linking";
import type { TronCoinUIHost } from "../host";
import type { TronVote } from "../types";
import { relativeTime } from "../relativeTime";
import { useOpenTronStaking } from "../tronStaking";
import { useTronVotes } from "../useTronVotes";

const STAKING_URL =
  "https://www.ledger.com/staking/staking-tron?utm_source=ledger_live_desktop&utm_medium=self_referral&utm_content=tron";
const TRON_NAME = getCryptoCurrencyById("tron").name;

type Translate = ReturnType<typeof useTranslation>["t"];
type HeaderAction = NonNullable<AccountDelegationsProps["headerActions"]>[number];

const buildRows = (
  t: Translate,
  {
    votes,
    tronPower,
    durationDays,
  }: { votes: readonly TronVote[]; tronPower: number; durationDays: number },
): AccountDelegationsProps["rows"] =>
  votes.map(({ name, address, voteCount }) => ({
    id: address,
    validator: { name: name ?? address },
    cells: {
      amount: { value: String(voteCount), sensitive: true },
      percentTP: {
        value: `${Math.round(100 * Number((voteCount * 1e2) / tronPower)) / 100} %`,
      },
      duration: {
        value: durationDays
          ? t("delegation.durationDays", { count: durationDays })
          : t("delegation.durationJustStarted"),
      },
    },
    actions: [],
  }));

const claimDisabledReason = (
  t: Translate,
  { hasRewards, formattedNextRewardDate }: { hasRewards: boolean; formattedNextRewardDate: string },
) =>
  hasRewards && formattedNextRewardDate
    ? t("tron.voting.nextRewardsDate", { date: formattedNextRewardDate })
    : t("tron.voting.noRewards");

const buildHeaderActions = (
  t: Translate,
  {
    showVotes,
    hasVotes,
    hasRewards,
    canClaimRewards,
    reward,
    formattedNextRewardDate,
  }: {
    showVotes: boolean;
    hasVotes: boolean;
    hasRewards: boolean;
    canClaimRewards: boolean;
    reward: string;
    formattedNextRewardDate: string;
  },
): HeaderAction[] => {
  const actions: HeaderAction[] = [];
  if (showVotes) {
    actions.push({
      id: "vote",
      label: t(hasVotes ? "tron.voting.emptyState.voteExisting" : "tron.voting.emptyState.vote"),
    });
  }
  if (hasVotes || canClaimRewards) {
    actions.push({
      id: "claim",
      label: t(hasRewards ? "tron.voting.claimAvailableRewards" : "tron.voting.claimRewards", {
        amount: reward,
      }),
      disabledReason: canClaimRewards
        ? undefined
        : claimDisabledReason(t, { hasRewards, formattedNextRewardDate }),
    });
  }
  return actions;
};

const buildFooter = (
  t: Translate,
  {
    showVotes,
    tronPower,
    totalVotesUsed,
    discreet,
    canEarn,
  }: {
    showVotes: boolean;
    tronPower: number;
    totalVotesUsed: number;
    discreet: boolean;
    canEarn: boolean;
  },
): AccountDelegationsProps["footer"] => {
  const percentVotesUsed = Math.floor(100 * (totalVotesUsed / tronPower)) / 100;
  if (!showVotes || percentVotesUsed >= 1) return undefined;
  return {
    title: t("tron.voting.remainingVotes.title", {
      amount: discreet ? "***" : tronPower - totalVotesUsed,
    }),
    description: t("tron.voting.remainingVotes.description"),
    actionLabel: t("tron.voting.remainingVotes.button"),
    actionDisabled: !canEarn,
  };
};

export function useAccountDetailDelegationsViewModel(
  host: TronCoinUIHost,
  props: CoinUIAccountProps,
): AccountDelegationsProps | null {
  const { t } = useTranslation();
  const openLink = useOpenLink();
  const stakingUrl = useLocalizedUrl(STAKING_URL);
  const coinUIHost = useCoinUIHost();
  const discreet = coinUIHost.useDiscreetMode();
  const openStaking = useOpenTronStaking();
  const canEarn = coinUIHost.useCanEarn(props.accountUUID);
  const tronVotes = useTronVotes(host, props);
  const { accountUUID } = props;

  const onSelectHeaderAction = useCallback(
    (actionId: string) => {
      if (actionId === "vote") openStaking(accountUUID, "vote");
      if (actionId === "claim") openStaking(accountUUID, "claim");
    },
    [openStaking, accountUUID],
  );
  const startEarning = useCallback(
    () => openStaking(accountUUID, "stake"),
    [openStaking, accountUUID],
  );
  const onOpenValidator = useCallback(
    (address: string) => {
      const explorerUrl = tronVotes?.votes.find(vote => vote.address === address)?.explorerUrl;
      if (explorerUrl) openLink(explorerUrl);
    },
    [tronVotes, openLink],
  );
  const onLearnMore = useCallback(() => openLink(stakingUrl), [openLink, stakingUrl]);

  if (!tronVotes) return null;

  const {
    votes,
    tronPower,
    totalVotesUsed,
    unwithdrawnReward,
    hasRewards,
    durationDays,
    nextRewardDate,
  } = tronVotes;
  const formattedNextRewardDate = nextRewardDate ? relativeTime(nextRewardDate) : "";
  const canClaimRewards = hasRewards && !formattedNextRewardDate;
  const hasVotes = votes.length > 0;
  const showVotes = tronPower > 0 && hasVotes;

  return {
    title: t("tron.voting.header"),
    validatorColumnLabel: t("delegation.validator"),
    columns: [
      { id: "amount", label: t("delegation.amount") },
      { id: "percentTP", label: t("tron.voting.percentageTP") },
      { id: "duration", label: t("delegation.duration") },
    ],
    rows: showVotes ? buildRows(t, { votes, tronPower, durationDays }) : [],
    headerActions: buildHeaderActions(t, {
      showVotes,
      hasVotes,
      hasRewards,
      canClaimRewards,
      reward: unwithdrawnReward,
      formattedNextRewardDate,
    }),
    emptyState: {
      description: t(
        tronPower > 0 ? "tron.voting.emptyState.votesDesc" : "tron.voting.emptyState.description",
        { name: TRON_NAME },
      ),
      learnMoreLabel: t("tron.voting.emptyState.info"),
      actionLabel: t(tronPower > 0 ? "tron.voting.emptyState.vote" : "delegation.title"),
      actionDisabled: !canEarn,
    },
    footer: buildFooter(t, { showVotes, tronPower, totalVotesUsed, discreet, canEarn }),
    discreet,
    rowActionsLabel: t("common.manage"),
    onOpenValidator,
    onSelectRowAction: () => undefined,
    onSelectHeaderAction,
    onStartDelegating: startEarning,
    onLearnMore,
    onSelectFooterAction: startEarning,
    testID: "account-detail-tron-votes",
  };
}
