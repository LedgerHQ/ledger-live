import { useCallback } from "react";
import { useTranslation } from "react-i18next";
import { AccountIdSchema } from "@domain/entity-account";
import { getDefaultExplorerView, getValidatorExplorer } from "@domain/entity-currency-crypto";
import type { AccountDelegationsProps } from "@features/flow-account-detail-delegations";
import { useFeature } from "@features/platform-feature-flags";
import { shortAddressPreview } from "@ledgerhq/live-common/account/index";
import {
  getCurrentVoteDelegation,
  getDeregistrationKind,
  getVoteDelegationEffect,
  type DeregistrationKind,
} from "@ledgerhq/live-common/families/cardano/drep";
import type { CardanoAccount } from "@ledgerhq/live-common/families/cardano/types";
import { useDispatch } from "LLD/hooks/redux";
import { urls } from "~/config/urls";
import { openModal } from "~/renderer/actions/modals";
import { openURL } from "~/renderer/linking";
import { openCardanoDialog } from "../cardanoDialog";
import { trackGovernanceButton } from "../governanceAnalytics";

const CHANGE = "change";
const STOP = "stop";
const RECOVER_DEPOSIT = "recoverDeposit";

/** Keeps the bech32 prefix and checksum readable where the table cuts long text. */
const DREP_ID_PREVIEW_LENGTH = 24;

const trackButton = (button: string) => trackGovernanceButton("Page Account", button);

/** Props of the vote delegation block, or null when the block is not shown. */
export const useCardanoVoteDelegationViewModel = (
  account: CardanoAccount,
): AccountDelegationsProps | null => {
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const enabled = useFeature("cardanoVoteDelegation")?.enabled === true;
  const current = getCurrentVoteDelegation(account.cardanoResources.delegation);
  const explorerUrl =
    current.type === "drep"
      ? getValidatorExplorer(getDefaultExplorerView(account.currency), current.dRepId)
      : undefined;

  const onOpenValidator = useCallback(() => {
    if (!explorerUrl) return;
    trackButton("DRep explorer");
    openURL(explorerUrl, "OpenURL", {}, { sensitive: true });
  }, [explorerUrl]);

  const onLearnMore = useCallback(() => {
    trackButton("How vote delegation works");
    openURL(urls.cardanoStakingRewards);
  }, []);

  const openFlow = (button: string) => {
    trackButton(button);
    dispatch(openCardanoDialog(AccountIdSchema.parse(account.id), { screen: "voteDelegation" }));
  };

  const openDeregistration = (button: string, kind: DeregistrationKind) => {
    trackButton(button);
    dispatch(openModal("MODAL_CARDANO_UNDELEGATE", { account, kind }));
  };

  const onSelectAction = (actionId: string) => {
    if (actionId === CHANGE) openFlow("Change vote delegation");
    if (actionId === STOP) openDeregistration("Stop vote delegation", "stopVote");
    if (actionId === RECOVER_DEPOSIT) openDeregistration("Recover deposit", "recoverDeposit");
  };

  const deregistrationKind = getDeregistrationKind(account);
  const canStop = deregistrationKind === "stopVote";
  const isUnsupported = current.type === "unsupported";
  if (!enabled || (isUnsupported && !canStop)) return null;

  const stopAction = { id: STOP, label: t("cardano.voteDelegation.stop") };
  const commonProps = {
    title: t("cardano.voteDelegation.title"),
    columns: [],
    onSelectRowAction: (_rowId: string, actionId: string) => onSelectAction(actionId),
    onSelectHeaderAction: onSelectAction,
    onStartDelegating: () => openFlow("Start vote delegation"),
    testID: "account-detail-cardano-vote-delegation",
  };
  if (isUnsupported) return { ...commonProps, rows: [], headerActions: [stopAction] };

  // A DRep's retirement ends the vote delegation, even when the DRep registers again: show it as none.
  const isNone = current.type === "none" || getVoteDelegationEffect(account) === "notEffective";

  const actions = [
    { id: CHANGE, label: t("cardano.voteDelegation.change") },
    ...(canStop ? [stopAction] : []),
  ];

  const rows: AccountDelegationsProps["rows"] = isNone
    ? []
    : [
        current.type === "drep"
          ? {
              id: current.dRepId,
              validator: current.name
                ? {
                    name: current.name,
                    description: shortAddressPreview(current.dRepId, DREP_ID_PREVIEW_LENGTH),
                  }
                : { name: shortAddressPreview(current.dRepId, DREP_ID_PREVIEW_LENGTH) },
              cells: {},
              actions,
            }
          : {
              id: current.type,
              validator: {
                name: t(`cardano.voteTarget.${current.type}`),
                description: t(`cardano.voteDelegation.${current.type}Description`),
              },
              cells: {},
              actions,
            },
      ];

  return {
    ...commonProps,
    validatorColumnLabel: t("cardano.voteDelegation.dRep"),
    rows,
    headerActions:
      deregistrationKind === "recoverDeposit"
        ? [{ id: RECOVER_DEPOSIT, label: t("cardano.voteDelegation.recoverDeposit") }]
        : [],
    emptyState: {
      description: t("cardano.voteDelegation.empty"),
      learnMoreLabel: t("cardano.voteDelegation.howItWorks"),
      actionLabel: t("cardano.voteDelegation.start"),
    },
    onOpenValidator: explorerUrl && !isNone ? onOpenValidator : undefined,
    rowActionsLabel: t("common.manage"),
    onLearnMore,
  };
};
