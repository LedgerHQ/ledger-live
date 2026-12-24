import type { AnyAccountId } from "@ledgerhq/types-live";
import React from "react";
import type { InfoStateProps } from "@shared/ui-info-state";
import TranslatedError from "~/components/TranslatedError";
import { useTranslation } from "~/context/Locale";
import {
  makeBroadcastingInfoState,
  SignAndBroadcastSheet,
} from "../components/SignAndBroadcast/SignAndBroadcastSheet";
import type { SignInfoStep } from "../components/SignAndBroadcast/useSignAndBroadcast";
import type { useSignTokenEdit } from "./useSignTokenEdit";

type ViewModel = ReturnType<typeof useSignTokenEdit>;

type Props = Readonly<{ viewModel: ViewModel; accountId: AnyAccountId }>;

const TRACK_NAMES: Record<SignInfoStep, string> = {
  broadcasting: "EditBroadcasting",
  success: "EditSuccess",
  error: "EditError",
};

function useInfoState(viewModel: ViewModel): InfoStateProps {
  const { t } = useTranslation();
  const closeCta = { label: t("common.close"), onPress: viewModel.onClose };

  switch (viewModel.infoStep) {
    case "broadcasting":
      return makeBroadcastingInfoState(
        t("send.newSendFlow.processingTransaction"),
        "xrp-edit-token-broadcasting",
      );
    case "success":
      return {
        preset: "success",
        title: t("xrp.tokenSettings.success.title"),
        description: t("xrp.tokenSettings.success.description"),
        primaryCta: { label: t("common.gotit"), onPress: viewModel.onClose },
        testID: "xrp-edit-token-success",
      };
    case "error":
      return {
        preset: "error",
        testID: "xrp-edit-token-error",
        title: t("xrp.tokenSettings.error.title"),
        description: <TranslatedError error={viewModel.signError} />,
        ...(viewModel.isSigned
          ? {
              // Edit details checks the transaction again before it signs a new one
              primaryCta: closeCta,
              banner: {
                appearance: "warning",
                description: t("xrp.tokenSettings.error.broadcastError"),
                testID: "xrp-edit-token-broadcast-error",
              },
            }
          : {
              primaryCta: {
                label: t("common.tryAgain"),
                onPress: viewModel.onSign,
                testID: "xrp-edit-token-retry",
              },
              secondaryCta: closeCta,
            }),
      };
  }
}

export default function SignTokenEditSheets(props: Props) {
  const infoState = useInfoState(props.viewModel);

  return (
    <SignAndBroadcastSheet
      flow={props.viewModel}
      infoState={infoState}
      trackCategory="XrpManageTokenFlow"
      trackName={TRACK_NAMES[props.viewModel.infoStep]}
      testID="xrp-edit-token-sheet"
      accountId={props.accountId}
    />
  );
}
