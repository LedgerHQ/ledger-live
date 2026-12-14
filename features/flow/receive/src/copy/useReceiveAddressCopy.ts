import { useMemo } from "react";
import { useTranslation } from "@shared/i18n";
import type { ReceiveAddressOptionId } from "../logic/toReceiveAddressOptions";
import type { ReceiveGateActionId, ReceiveNoticeKind } from "../logic/toReceiveNotices";
import type { ReceiveGateType } from "../types";

export const RECEIVE_HELP_QUESTIONS = ["receiveFromExchange", "receiveSecurely"] as const;

export type ReceiveHelpQuestionId = (typeof RECEIVE_HELP_QUESTIONS)[number];

export type ReceiveAddressCopy = Readonly<{
  title: string;
  networkLabel: string;
  closeLabel: string;
  backLabel: string;
  selectAddressTitle: string;
  addressOptionLabels: Readonly<Record<ReceiveAddressOptionId, string>>;
  errorTitle: string;
  errorDescription: string;
  retryLabel: string;
  copyLabel: string;
  copiedLabel: string;
  shareLabel: string;
  verifyLabel: string;
  verifyHintMessage: string;
  verifyHintGotIt: string;
  noticeTexts: Readonly<Record<ReceiveNoticeKind, string>>;
  gateActionLabels: Readonly<Record<ReceiveGateActionId, string>>;
  learnMoreLabel: string;
  continueLabel: string;
  helpCardTitle: string;
  helpTitle: string;
  helpQuestions: Readonly<Record<ReceiveHelpQuestionId, string>>;
  memoTitle: string;
  memoDescription: string;
  memoGotIt: string;
  gates: Readonly<
    Record<ReceiveGateType, Readonly<{ title: string; description: string; actionLabel: string }>>
  >;
  sanctionedTitle: string;
  sanctionedDescription: (address: string) => string;
}>;

/** The labels of the address screen, under the `receiveAddress` namespace. */
export function useReceiveAddressCopy({
  assetTicker,
  networkName,
}: Readonly<{ assetTicker: string; networkName: string }>): ReceiveAddressCopy {
  const { t } = useTranslation();

  return useMemo(
    () => ({
      title: t("receiveAddress.title", { asset: assetTicker }),
      networkLabel: t("receiveAddress.networkLabel", { network: networkName }),
      closeLabel: t("receiveAddress.close"),
      backLabel: t("receiveAddress.back"),
      selectAddressTitle: t("receiveAddress.selectAddress.title"),
      addressOptionLabels: {
        transparent: t("receiveAddress.addressOptions.transparent"),
        shielded: t("receiveAddress.addressOptions.shielded"),
      },
      errorTitle: t("receiveAddress.error.title"),
      errorDescription: t("receiveAddress.error.description"),
      retryLabel: t("receiveAddress.error.retry"),
      copyLabel: t("receiveAddress.actions.copy"),
      copiedLabel: t("receiveAddress.actions.copied"),
      shareLabel: t("receiveAddress.actions.share"),
      verifyLabel: t("receiveAddress.actions.verify"),
      verifyHintMessage: t("receiveAddress.verifyHint.message"),
      verifyHintGotIt: t("receiveAddress.verifyHint.gotIt"),
      noticeTexts: {
        utxo: t("receiveAddress.notices.utxo"),
        taproot: t("receiveAddress.notices.taproot"),
        dashStaking: t("receiveAddress.notices.dashStaking"),
        tronInactiveAccount: t("receiveAddress.notices.tronInactiveAccount"),
        tezosDelegation: t("receiveAddress.notices.tezosDelegation"),
        zcashPrivateNotEnabled: t("receiveAddress.notices.zcashPrivateNotEnabled"),
        hederaTokenAssociation: t("receiveAddress.notices.hederaTokenAssociation"),
        xrpAddToken: t("receiveAddress.notices.xrpAddToken"),
        unverifiableAddress: t("receiveAddress.notices.unverifiableAddress"),
      },
      gateActionLabels: {
        associateToken: t("receiveAddress.notices.hederaTokenAssociationAction"),
        addToken: t("receiveAddress.notices.xrpAddTokenAction"),
      },
      learnMoreLabel: t("receiveAddress.notices.learnMore"),
      continueLabel: t("receiveAddress.serviceStatus.continue"),
      helpCardTitle: t("receiveAddress.help.cardTitle"),
      helpTitle: t("receiveAddress.help.title"),
      helpQuestions: {
        receiveFromExchange: t("receiveAddress.help.receiveFromExchange"),
        receiveSecurely: t("receiveAddress.help.receiveSecurely"),
      },
      memoTitle: t("receiveAddress.memoTag.title"),
      memoDescription: t("receiveAddress.memoTag.description"),
      memoGotIt: t("receiveAddress.memoTag.gotIt"),
      gates: {
        onboarding: {
          title: t("receiveAddress.gates.onboarding.title"),
          description: t("receiveAddress.gates.onboarding.description", { network: networkName }),
          actionLabel: t("receiveAddress.gates.onboarding.action"),
        },
        activation: {
          title: t("receiveAddress.gates.activation.title", { asset: assetTicker }),
          description: t("receiveAddress.gates.activation.description", {
            asset: assetTicker,
            network: networkName,
          }),
          actionLabel: t("receiveAddress.gates.activation.action", { asset: assetTicker }),
        },
      },
      sanctionedTitle: t("receiveAddress.sanctioned.title"),
      sanctionedDescription: address => t("receiveAddress.sanctioned.description", { address }),
    }),
    [t, assetTicker, networkName],
  );
}
