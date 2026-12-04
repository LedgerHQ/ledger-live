import { useCallback } from "react";
import { useSelector } from "react-redux";
import {
  selectAccountAssetBalance,
  type WithAccountBalances,
} from "@domain/entity-account-balance";
import {
  selectAccountTronResources,
  type AccountFamilyTronState,
} from "@domain/entity-account-family-tron";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import type { AccountDelegationsProps } from "@features/flow-account-detail-delegations";
import { useAccountData } from "@features/platform-account-data";
import { useCoinUIHost, type CoinUIAccountProps } from "@features/platform-coin-ui";
import { useTranslation } from "@shared/i18n";
import { useOpenLink } from "@shared/linking";
import { formatDateFromNow } from "../formatDateFromNow";
import type { TronCoinUIHost } from "../host";
import { TRON_ASSET_ID } from "../tronAssetId";
import { YIELD_ID } from "../tronStaking";
import type { TronVote } from "../types";
import { useTronVotes } from "../useTronVotes";

const STAKING_URL =
  "https://www.ledger.com/staking-tron?utm_source=ledger_live_mobile&utm_medium=self_referral&utm_content=tron";
const TRON_NAME = getCryptoCurrencyById("tron").name;
const MIN_FREEZE_BALANCE = BigInt(1_000_000);

type RootState = WithAccountBalances & { accountFamilyTron: AccountFamilyTronState };
type Translate = ReturnType<typeof useTranslation>["t"];
type HeaderAction = NonNullable<AccountDelegationsProps["headerActions"]>[number];

type TitleInput = { showVotes: boolean; tronPower: number; votesCount: number };

const buildTitle = (t: Translate, { showVotes, tronPower, votesCount }: TitleInput) => {
  if (showVotes) return t("tron.voting.header", { total: votesCount });
  return t(tronPower > 0 ? "tron.voting.votes.title" : "account.delegation.info.title");
};

const buildRows = (votes: readonly TronVote[], duration: string): AccountDelegationsProps["rows"] =>
  votes.map(({ name, address, voteCount }) => ({
    id: address,
    validator: { name: name ?? address, description: duration || undefined },
    cells: { amount: { value: String(voteCount), sensitive: true } },
    actions: [],
  }));

const buildHeaderActions = (
  t: Translate,
  { showVotes, hasRewards }: { showVotes: boolean; hasRewards: boolean },
): HeaderAction[] => {
  const actions: HeaderAction[] = [];
  if (showVotes) actions.push({ id: "vote", label: t("tron.voting.manageVotes") });
  if (hasRewards || showVotes) {
    actions.push({
      id: "claim",
      label: t("tron.voting.rewards.button"),
      disabledReason: hasRewards ? undefined : t("tron.voting.noRewards"),
    });
  }
  return actions;
};

export function useAccountDetailDelegationsViewModel(
  host: TronCoinUIHost,
  props: CoinUIAccountProps,
): AccountDelegationsProps | null {
  const { t } = useTranslation();
  const openLink = useOpenLink();
  const coinUIHost = useCoinUIHost();
  const discreet = coinUIHost.useDiscreetMode();
  const navigate = coinUIHost.useNavigate();
  const { accountUUID, tokenId } = props;
  const canEarn = coinUIHost.useCanEarn(accountUUID);
  const tronVotes = useTronVotes(host, props);
  const spendableBalance = useSelector(
    (state: RootState) =>
      selectAccountAssetBalance(state, accountUUID, TRON_ASSET_ID)?.spendableBalance,
  );
  const lastVotedDate = useSelector(
    (state: RootState) => selectAccountTronResources(state, accountUUID)?.lastVotedDate,
  );

  useAccountData("balance", tokenId ? undefined : accountUUID);

  const onSelectHeaderAction = useCallback(
    (actionId: string) =>
      navigate({
        type: "earnProvider",
        accountUUID,
        yieldId: YIELD_ID,
        pendingAction: actionId === "claim" ? "CLAIM_REWARDS" : "REVOTE",
      }),
    [navigate, accountUUID],
  );
  const onStartDelegating = useCallback(
    () => navigate({ type: "earn", accountUUID }),
    [navigate, accountUUID],
  );
  const onOpenValidator = useCallback(
    (address: string) => {
      const explorerUrl = tronVotes?.votes.find(vote => vote.address === address)?.explorerUrl;
      if (explorerUrl) openLink(explorerUrl);
    },
    [tronVotes, openLink],
  );
  const onLearnMore = useCallback(() => openLink(STAKING_URL), [openLink]);

  if (!tronVotes) return null;

  const { votes, tronPower, totalVotesUsed, hasRewards } = tronVotes;
  const showVotes = tronPower > 0 && votes.length > 0;
  const canFreeze = spendableBalance !== undefined && BigInt(spendableBalance) > MIN_FREEZE_BALANCE;
  if (!hasRewards && !showVotes && !canFreeze) return null;

  const duration = lastVotedDate ? formatDateFromNow(t, new Date(lastVotedDate).valueOf()) : "";

  return {
    title: buildTitle(t, { showVotes, tronPower, votesCount: votes.length }),
    validatorColumnLabel: t("delegation.validator"),
    columns: [{ id: "amount", label: t("tron.voting.Amount") }],
    rows: showVotes ? buildRows(votes, duration) : [],
    headerActions: buildHeaderActions(t, { showVotes, hasRewards }),
    emptyState: {
      description: t(
        tronPower > 0 ? "tron.voting.votes.description" : "tron.voting.delegationEarn",
        { name: TRON_NAME },
      ),
      learnMoreLabel: t("tron.voting.howItWorks"),
      actionLabel: t(tronPower > 0 ? "tron.voting.votes.cta" : "account.delegation.info.cta"),
      actionDisabled: !canEarn,
    },
    footer:
      showVotes && totalVotesUsed / tronPower < 1
        ? {
            title: t("tron.voting.remainingVotes.title"),
            description: t("tron.voting.remainingVotes.description"),
          }
        : undefined,
    discreet,
    rowActionsLabel: t("common.seeMore"),
    openValidatorLabel: t("delegation.validator"),
    onOpenValidator,
    onSelectRowAction: () => undefined,
    onSelectHeaderAction,
    onStartDelegating,
    onLearnMore,
    testID: "account-detail-tron-votes",
  };
}
