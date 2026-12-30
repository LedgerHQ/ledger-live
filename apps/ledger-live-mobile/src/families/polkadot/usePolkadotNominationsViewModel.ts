import { useCallback } from "react";
import { Linking } from "react-native";
import BigNumber from "bignumber.js";
import { shortAddressPreview } from "@ledgerhq/live-common/account/index";
import { formatCurrencyUnit } from "@ledgerhq/live-common/currencies/index";
import {
  canNominate,
  hasExternalController,
  hasExternalStash,
  hasMinimumBondBalance,
  hasPendingOperationType,
} from "@ledgerhq/live-common/families/polkadot/logic";
import { usePolkadotPreloadData } from "@ledgerhq/live-common/families/polkadot/react";
import type {
  PolkadotAccount,
  PolkadotNomination,
  PolkadotValidator,
} from "@ledgerhq/live-common/families/polkadot/types";
import type {
  AccountDelegationsProps,
  DelegationCell,
  DelegationStatus,
} from "@features/flow-account-detail-delegations";
import { useAccountUnit } from "LLM/hooks/useAccountUnit";
import { useStake } from "LLM/hooks/useStake/useStake";
import { NavigatorName, ScreenName } from "~/const";
import { useTranslation } from "~/context/Locale";
import { useSelector } from "~/context/hooks";
import { discreetModeSelector } from "~/reducers/settings";
import { walletSelector } from "~/reducers/wallet";
import { urls } from "~/utils/urls";
import { usePolkadotNavigation } from "./usePolkadotNavigation";

const APPEARANCE = {
  active: "success",
  inactive: "neutral",
  waiting: "neutral",
  notValidator: "warning",
} as const satisfies Record<string, DelegationStatus["appearance"]>;

const noop = () => undefined;

const statusOf = ({ status }: PolkadotNomination) => status || "notValidator";

export const usePolkadotNominationsViewModel = (account: PolkadotAccount) => {
  const { t } = useTranslation();
  const discreet = useSelector(discreetModeSelector);
  const walletState = useSelector(walletSelector);
  const unit = useAccountUnit(account);
  const { getRouteParamsForPlatformApp } = useStake();
  const { navigateTo, openExplorer } = usePolkadotNavigation(account);
  const { staking, validators, minimumBondBalance } = usePolkadotPreloadData(account.currency);
  const { lockedBalance, controller, stash } = account.polkadotResources;
  const nominations = account.polkadotResources.nominations ?? [];

  const electionOpen = staking?.electionClosed === false;
  const electionReason = electionOpen ? t("polkadot.info.electionOpen.description") : undefined;
  const hasPendingBond = hasPendingOperationType(account, "BOND");
  const nominateEnabled = !electionOpen && canNominate(account, minimumBondBalance);
  const earnsFirst = !lockedBalance.gt(0) && !hasPendingBond;

  const nominateBlockedReason = () =>
    hasMinimumBondBalance(account, minimumBondBalance)
      ? t("polkadot.nomination.nominateUnavailable")
      : t("polkadot.bondedBalanceBelowMinimum", {
          minimumBondBalance: formatCurrencyUnit(unit, new BigNumber(minimumBondBalance), {
            showCode: true,
          }),
        });

  const nominate = useCallback(() => {
    navigateTo(NavigatorName.PolkadotNominateFlow, ScreenName.PolkadotNominateSelectValidators);
  }, [navigateTo]);

  const setController = useCallback(() => {
    navigateTo(
      NavigatorName.PolkadotSimpleOperationFlow,
      ScreenName.PolkadotSimpleOperationStarted,
      { mode: "setController" },
    );
  }, [navigateTo]);

  const earnRewards = useCallback(() => {
    const route = getRouteParamsForPlatformApp(account, walletState, account) ?? {
      screen: ScreenName.PlatformApp,
      params: {
        platform: "stakekit",
        name: "StakeKit",
        yieldId: "polkadot-dot-validator-staking",
      },
    };
    navigateTo(NavigatorName.Base, route.screen, route.params);
  }, [account, getRouteParamsForPlatformApp, navigateTo, walletState]);

  const base = {
    title: t("polkadot.nomination.header"),
    columns: [],
    rows: [],
    discreet,
    onSelectRowAction: noop,
    onSelectHeaderAction: noop,
    onStartDelegating: noop,
    onLearnMore: () => Linking.openURL(urls.polkadotStaking),
    testID: "account-detail-polkadot-nominations",
  } satisfies AccountDelegationsProps;
  const learnMoreLabel = t("polkadot.nomination.emptyState.info");

  const unsupported = (address: string | null | undefined, description: string) => ({
    ...base,
    emptyState: {
      description,
      learnMoreLabel,
      actionLabel: address ? t("polkadot.nomination.viewAddress") : undefined,
    },
    onStartDelegating: () => openExplorer(address),
  });

  if (hasExternalController(account)) {
    const props: AccountDelegationsProps = {
      ...unsupported(
        controller,
        t("polkadot.nomination.externalControllerText", {
          address: shortAddressPreview(controller ?? ""),
        }),
      ),
      headerActions: [
        {
          id: "setController",
          label: t("polkadot.nomination.setController"),
          disabledReason: electionReason,
        },
      ],
      onSelectHeaderAction: setController,
    };
    return { props, isUnsupported: true };
  }
  if (hasExternalStash(account)) {
    const props: AccountDelegationsProps = unsupported(
      stash,
      t("polkadot.nomination.externalStashText", { address: shortAddressPreview(stash ?? "") }),
    );
    return { props, isUnsupported: true };
  }

  const formatAmount = (amount: PolkadotNomination["value"]) =>
    formatCurrencyUnit(unit, amount, { showCode: true });

  const detailCells = (
    nomination: PolkadotNomination,
    validator: PolkadotValidator | undefined,
  ): Record<string, DelegationCell> => {
    const status = statusOf(nomination);
    const commission = {
      value: validator?.commission ? `${validator.commission.multipliedBy(100).toFixed(2)} %` : "-",
    };
    if (status === "waiting") return { commission };
    if (status === "notValidator") return {};
    const count = { nominatorsCount: validator?.nominatorsCount };
    return {
      amount: { value: formatAmount(nomination.value), sensitive: true },
      commission,
      nominators: {
        value: validator?.isOversubscribed
          ? t("polkadot.nomination.oversubscribed", count)
          : t("polkadot.nomination.nominatorsCount", count),
      },
      ...(validator?.totalBonded
        ? { totalStake: { value: formatAmount(validator.totalBonded) } }
        : {}),
    };
  };

  const hasNominations = nominations.length > 0;
  const hasActiveNomination = nominations.some(({ status }) => status === "active");
  const sorted = [...nominations].sort(
    (a, b) => Number(b.status === "active") - Number(a.status === "active"),
  );
  const pendingBondNotice =
    !lockedBalance.gt(0) && hasPendingBond
      ? t("polkadot.nomination.hasPendingBondOperation")
      : undefined;

  const isNominateBlocked = !electionOpen && !earnsFirst && !nominateEnabled;

  const props: AccountDelegationsProps = {
    ...base,
    columns: [
      { id: "amount", label: t("polkadot.nomination.amount") },
      { id: "commission", label: t("polkadot.nomination.commission") },
      { id: "nominators", label: t("polkadot.nomination.nominators") },
      { id: "totalStake", label: t("polkadot.nomination.totalStake") },
    ],
    rows: sorted.map(nomination => {
      const validator = validators.find(item => item.address === nomination.address);
      const status = statusOf(nomination);
      return {
        id: nomination.address,
        validator: { name: validator?.identity || shortAddressPreview(nomination.address) },
        status: {
          label: t(`polkadot.nomination.${status}`),
          appearance: APPEARANCE[status],
          tooltip: t(`polkadot.nomination.${status}Info`),
        },
        details: nomination.address,
        cells: detailCells(nomination, validator),
        actions: [],
      };
    }),
    headerActions: hasNominations
      ? [
          {
            id: "nominate",
            label: t("polkadot.nomination.nominate"),
            disabledReason: nominateEnabled
              ? undefined
              : (electionReason ?? nominateBlockedReason()),
          },
        ]
      : [],
    emptyState: {
      description: [
        t("polkadot.nomination.emptyState.description", { name: account.currency.name }),
        electionReason,
        pendingBondNotice,
        isNominateBlocked && !pendingBondNotice ? nominateBlockedReason() : undefined,
      ]
        .filter(Boolean)
        .join(" "),
      learnMoreLabel,
      actionLabel: t(
        earnsFirst ? "polkadot.nomination.emptyState.cta" : "polkadot.nomination.nominate",
      ),
      actionDisabled: electionOpen || (!earnsFirst && !nominateEnabled),
    },
    footer: hasActiveNomination
      ? undefined
      : {
          title: t("polkadot.nomination.noActiveNominations"),
          description: t("polkadot.nomination.emptyState.description"),
          actionLabel: learnMoreLabel,
        },
    openValidatorLabel: t("delegation.validator"),
    onOpenValidator: openExplorer,
    onSelectHeaderAction: nominate,
    onStartDelegating: earnsFirst ? earnRewards : nominate,
    onSelectFooterAction: () => Linking.openURL(urls.polkadotStaking),
  };
  return { props, isUnsupported: false };
};
