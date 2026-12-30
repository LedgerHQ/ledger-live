import React from "react";
import { useTranslation } from "react-i18next";
import type { SignTransactionIntentWithResultJobState } from "@ledgerhq/live-common/intents/signTransactionIntent";
import { InfoState } from "@shared/ui-info-state";
import { SignTransactionIntentComponentLWD } from "LLD/features/Send/screens/Signature/intents/signTransactionIntent/componentLWD";
import TranslatedError from "~/renderer/components/TranslatedError";
import type { VoteDelegationIntentExtraProps } from "./types";

type Props = Readonly<{
  jobState: SignTransactionIntentWithResultJobState | undefined;
  extraProps: VoteDelegationIntentExtraProps;
  onClose: () => void;
}>;

export function VoteDelegationIntentComponent({ jobState, extraProps, onClose }: Props) {
  const { t } = useTranslation();
  const isAppOutdated = jobState?.type === "error" && jobState.error.name === "UpdateYourApp";

  if (!isAppOutdated) {
    return (
      <SignTransactionIntentComponentLWD
        jobState={jobState}
        extraProps={extraProps}
        onClose={onClose}
      />
    );
  }

  return (
    <InfoState
      preset="info"
      size="hug"
      title={<TranslatedError error={jobState.error} field="title" />}
      description={<TranslatedError error={jobState.error} field="description" />}
      primaryCta={{
        label: t("deviceIntentExecutor.initialization.cta.openMyLedger"),
        onPress: extraProps.onOpenMyLedger,
      }}
      secondaryCta={{ label: t("common.close"), onPress: onClose }}
      testID="cardano-vote-app-outdated"
    />
  );
}
