import { useCallback } from "react";
import { Linking } from "react-native";
import { getDefaultExplorerView, getValidatorExplorer } from "@domain/entity-currency-crypto";
import type { AccountDelegationsProps } from "@features/flow-account-detail-delegations";
import { useFeature } from "@features/platform-feature-flags";
import { shortAddressPreview } from "@ledgerhq/live-common/account/index";
import { getCurrentVoteDelegation } from "@ledgerhq/live-common/families/cardano/drep";
import type { CardanoAccount } from "@ledgerhq/live-common/families/cardano/types";
import { track } from "@shared/analytics";
import { useTranslation } from "~/context/Locale";
import { urls } from "~/utils/urls";

const noop = () => {};

/** Keeps the bech32 prefix and checksum readable where the list cuts long text. */
const DREP_ID_PREVIEW_LENGTH = 24;

const trackButton = (button: string) =>
  track("button_clicked2", {
    flow: "governance",
    page: "Page Account",
    button,
    currency: "ADA",
  });

/** Props of the vote delegation block, or null when the block is not shown. */
export const useCardanoVoteDelegationViewModel = (
  account: CardanoAccount,
): AccountDelegationsProps | null => {
  const { t } = useTranslation();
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

  if (!enabled || current.type === "unsupported") return null;

  // The protocol clears the vote delegation of a retired DRep: show it as none.
  const isNone = current.type === "none" || (current.type === "drep" && current.retired === true);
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
              actions: [],
            }
          : {
              id: current.type,
              validator: {
                name: t(`cardano.voteTarget.${current.type}`),
                description: t(`cardano.voteDelegation.${current.type}Description`),
              },
              cells: {},
              actions: [],
            },
      ];

  return {
    title: t("cardano.voteDelegation.title"),
    columns: [],
    rows,
    emptyState: {
      description: t("cardano.voteDelegation.empty"),
      learnMoreLabel: t("cardano.voteDelegation.howItWorks"),
    },
    openValidatorLabel: t("cardano.voteDelegation.openDRep"),
    onOpenValidator: canOpenExplorer ? onOpenValidator : undefined,
    // Only a DRep has more to show than its row: the explorer entry of the row sheet.
    onOpenRow: () => !canOpenExplorer,
    onSelectRowAction: noop,
    onSelectHeaderAction: noop,
    onStartDelegating: noop,
    onLearnMore,
    testID: "account-detail-cardano-vote-delegation",
  };
};
