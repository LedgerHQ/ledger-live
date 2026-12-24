import { useCallback } from "react";
import { Linking } from "react-native";
import { useNavigation, type NavigatorScreenParams } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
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
import { track } from "@shared/analytics";
import { NavigatorName, ScreenName } from "~/const";
import { useTranslation } from "~/context/Locale";
import { urls } from "~/utils/urls";
import { VOTE_DELEGATION_TRACKING } from "./VoteDelegationFlow/analytics";
import type { CardanoUndelegationFlowParamList } from "./UndelegationFlow/types";
import type { CardanoVoteDelegationFlowParamList } from "./VoteDelegationFlow/types";

type FlowParamList = {
  [NavigatorName.CardanoVoteDelegationFlow]: NavigatorScreenParams<CardanoVoteDelegationFlowParamList>;
  [NavigatorName.CardanoUndelegationFlow]: NavigatorScreenParams<CardanoUndelegationFlowParamList>;
};

const CHANGE = "change";
const STOP = "stop";
const RECOVER_DEPOSIT = "recoverDeposit";

const noop = () => {};

/** Keeps the bech32 prefix and checksum readable where the list cuts long text. */
const DREP_ID_PREVIEW_LENGTH = 24;

const trackButton = (button: string) =>
  track("button_clicked2", {
    ...VOTE_DELEGATION_TRACKING,
    page: "Page Account",
    button,
  });

/** Props of the vote delegation block, or null when the block is not shown. */
export const useCardanoVoteDelegationViewModel = (
  account: CardanoAccount,
): AccountDelegationsProps | null => {
  const { t } = useTranslation();
  const navigation = useNavigation<NativeStackNavigationProp<FlowParamList>>();
  const enabled = useFeature("cardanoVoteDelegation")?.enabled === true;
  const current = getCurrentVoteDelegation(account.cardanoResources.delegation);
  const explorerUrl =
    current.type === "drep"
      ? getValidatorExplorer(getDefaultExplorerView(account.currency), current.dRepId)
      : undefined;

  const onOpenValidator = useCallback(() => {
    if (!explorerUrl) return;
    trackButton("DRep explorer");
    Linking.openURL(explorerUrl);
  }, [explorerUrl]);

  const onLearnMore = useCallback(() => {
    trackButton("How vote delegation works");
    Linking.openURL(urls.cardanoStaking);
  }, []);

  const openFlow = useCallback(
    (button: string) => {
      trackButton(button);
      navigation.navigate(NavigatorName.CardanoVoteDelegationFlow, {
        screen: ScreenName.CardanoVoteDelegationTarget,
        params: { accountId: account.id },
      });
    },
    [account.id, navigation],
  );

  const openDeregistration = (button: string, kind: DeregistrationKind) => {
    trackButton(button);
    navigation.navigate(NavigatorName.CardanoUndelegationFlow, {
      screen: ScreenName.CardanoUndelegationSummary,
      params: { accountId: account.id, kind },
    });
  };

  const onSelectHeaderAction = (actionId: string) => {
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
    onSelectRowAction: noop,
    onSelectHeaderAction,
    onStartDelegating: () => openFlow("Start vote delegation"),
    testID: "account-detail-cardano-vote-delegation",
  };
  if (isUnsupported) return { ...commonProps, rows: [], headerActions: [stopAction] };

  // A DRep's retirement ends the vote delegation, even when the DRep registers again: show it as none.
  const isNone = current.type === "none" || getVoteDelegationEffect(account) === "notEffective";
  const canOpenExplorer = explorerUrl !== undefined && !isNone;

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
              details: current.dRepId,
              actions: [],
            }
          : {
              id: current.type,
              validator: {
                name: t(`cardano.voteTarget.${current.type}`),
                description: t(`cardano.voteDelegation.${current.type}Description`),
              },
              cells: {},
              details: t(`cardano.voteDelegation.${current.type}Details`),
              actions: [],
            },
      ];

  const headerActions = [
    ...(isNone ? [] : [{ id: CHANGE, label: t("cardano.voteDelegation.change") }]),
    ...(canStop ? [stopAction] : []),
    ...(deregistrationKind === "recoverDeposit"
      ? [{ id: RECOVER_DEPOSIT, label: t("cardano.voteDelegation.recoverDeposit") }]
      : []),
  ];

  return {
    ...commonProps,
    rows,
    headerActions,
    emptyState: {
      description: t("cardano.voteDelegation.empty"),
      learnMoreLabel: t("cardano.voteDelegation.howItWorks"),
      actionLabel: t("cardano.voteDelegation.start"),
    },
    openValidatorLabel: t("cardano.voteDelegation.openDRep"),
    onOpenValidator: canOpenExplorer ? onOpenValidator : undefined,
    onLearnMore,
  };
};
