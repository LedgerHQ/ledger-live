import { useCallback } from "react";
import { useNavigate } from "react-router";
import { useTranslation } from "react-i18next";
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
} from "@ledgerhq/live-common/families/polkadot/types";
import type {
  AccountDelegationsProps,
  DelegationStatus,
} from "@features/flow-account-detail-delegations";
import { delegationAmountCell } from "LLD/features/AccountDetail/utils/delegationAmountCell";
import { useDispatch } from "LLD/hooks/redux";
import { urls } from "~/config/urls";
import { openModal } from "~/renderer/actions/modals";
import { useDiscreetMode } from "~/renderer/components/Discreet";
import { useAccountUnit } from "~/renderer/hooks/useAccountUnit";
import { openURL } from "~/renderer/linking";
import { getAccountUrl } from "~/renderer/utils";
import { usePolkadotExplorerLink } from "./usePolkadotExplorerLink";

const STAKEKIT_CURRENCIES = new Set(["polkadot", "assethub_polkadot"]);
const NOMINATE = "nominate";
const SET_CONTROLLER = "setController";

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
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const discreet = useDiscreetMode();
  const unit = useAccountUnit(account);
  const openExplorer = usePolkadotExplorerLink(account);
  const { staking, validators, minimumBondBalance } = usePolkadotPreloadData(account.currency);
  const { lockedBalance, controller, stash } = account.polkadotResources;
  const nominations = account.polkadotResources.nominations ?? [];

  const electionOpen = staking?.electionClosed === false;
  const electionReason = electionOpen ? t("polkadot.nomination.electionOpenTooltip") : undefined;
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
    dispatch(openModal("MODAL_POLKADOT_NOMINATE", { account }));
  }, [account, dispatch]);

  const setController = useCallback(() => {
    dispatch(openModal("MODAL_POLKADOT_SIMPLE_OPERATION", { mode: "setController", account }));
  }, [account, dispatch]);

  const earnRewards = useCallback(() => {
    if (!STAKEKIT_CURRENCIES.has(account.currency.id)) {
      dispatch(openModal("MODAL_POLKADOT_REWARDS_INFO", { account }));
      return;
    }
    navigate("/platform/stakekit", {
      state: {
        yieldId: "polkadot-dot-validator-staking",
        accountId: account.id,
        returnTo: getAccountUrl(account.id),
      },
    });
  }, [account, dispatch, navigate]);

  const base = {
    title: t("polkadot.nomination.header"),
    columns: [],
    rows: [],
    discreet,
    onSelectRowAction: noop,
    onSelectHeaderAction: noop,
    onStartDelegating: noop,
    onLearnMore: () => openURL(urls.stakingPolkadot),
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
      headerActions: [{ id: SET_CONTROLLER, label: t("polkadot.nomination.setController") }],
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

  const hasNominations = nominations.length > 0;
  const hasActiveNomination = nominations.some(({ status }) => status === "active");
  const sorted = [...nominations].sort(
    (a, b) => Number(b.status === "active") - Number(a.status === "active"),
  );

  const emptyDisabledReason = () => {
    if (electionOpen) return electionReason;
    if (earnsFirst || nominateEnabled) return undefined;
    return hasPendingBond
      ? t("polkadot.nomination.hasPendingBondOperation")
      : nominateBlockedReason();
  };
  const emptyDescription = [
    t("polkadot.nomination.emptyState.description", { name: account.currency.name }),
    emptyDisabledReason(),
  ]
    .filter(Boolean)
    .join(" ");

  const props: AccountDelegationsProps = {
    ...base,
    validatorColumnLabel: t("delegation.validator"),
    statusColumnLabel: t("delegation.status"),
    columns: [
      { id: "commission", label: t("polkadot.nomination.commission") },
      { id: "totalStake", label: t("polkadot.nomination.totalStake") },
      { id: "amount", label: t("polkadot.nomination.amount") },
    ],
    rows: sorted.map(nomination => {
      const validator = validators.find(item => item.address === nomination.address);
      const status = statusOf(nomination);
      const isElected = status === "active" || status === "inactive";
      const total = validator?.totalBonded;
      return {
        id: nomination.address,
        validator: {
          name: validator?.identity || shortAddressPreview(nomination.address),
          description: validator?.identity ? nomination.address : undefined,
        },
        status: {
          label: t(`polkadot.nomination.${status}`),
          appearance: APPEARANCE[status],
          tooltip: t(`polkadot.nomination.${status}Tooltip`),
        },
        cells: {
          commission: {
            value: validator?.commission
              ? `${validator.commission.multipliedBy(100).toFixed(2)} %`
              : "-",
          },
          totalStake: {
            value: total?.gt(0)
              ? formatCurrencyUnit(unit, total, { showCode: true, showAllDigits: false })
              : "-",
          },
          amount: isElected ? delegationAmountCell(unit, nomination.value) : { value: "-" },
        },
        actions: [],
      };
    }),
    headerActions: hasNominations
      ? [
          {
            id: NOMINATE,
            label: t("polkadot.nomination.nominate"),
            disabledReason: nominateEnabled
              ? undefined
              : (electionReason ?? nominateBlockedReason()),
          },
        ]
      : [],
    emptyState: {
      description: emptyDescription,
      learnMoreLabel,
      actionLabel: earnsFirst ? t("delegation.title") : t("polkadot.nomination.nominate"),
      actionDisabled: earnsFirst ? electionOpen : !nominateEnabled,
    },
    footer: hasActiveNomination
      ? undefined
      : {
          title: t("polkadot.nomination.noActiveNominations"),
          description: t("polkadot.nomination.emptyState.description"),
          actionLabel: learnMoreLabel,
        },
    onOpenValidator: openExplorer,
    onSelectHeaderAction: nominate,
    onStartDelegating: earnsFirst ? earnRewards : nominate,
    onSelectFooterAction: () => openURL(urls.stakingPolkadot),
  };
  return { props, isUnsupported: false };
};
