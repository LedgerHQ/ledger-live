import React from "react";
import { StyleSheet, View } from "react-native";
import { Box, Spinner } from "@ledgerhq/lumen-ui-rnative";
import { InfoState } from "@shared/ui-info-state";
import type { SignRawTransactionIntentJobState } from "@ledgerhq/live-common/intents/signRawTransactionIntent";
import { DeviceActionContent } from "LLM/components/DeviceActionContent";
import ModalLock from "~/components/ModalLock";
import { useTranslation } from "~/context/Locale";
import { SponsoredStepHeader } from "../../../../components/SponsoredStepHeader";
import { RentTermsNotice } from "../../components/RentTermsNotice";

export type RentSignatureExtraProps = Readonly<{
  providerName: string;
  termsUrl: string | null;
  deviceName: string;
}>;

const styles = StyleSheet.create({
  loading: { flex: 1, minHeight: 320, alignItems: "center", justifyContent: "center" },
});

type SignRawTransactionIntentComponentLWMProps = Readonly<{
  jobState: SignRawTransactionIntentJobState | undefined;
  extraProps: RentSignatureExtraProps;
  onClose: () => void;
}>;

export function SignRawTransactionIntentComponentLWM({
  jobState,
  extraProps,
  onClose,
}: SignRawTransactionIntentComponentLWMProps) {
  if (!jobState) {
    return null;
  }

  const isCloseLocked = jobState.type !== "signed" && jobState.type !== "cancelled";

  return (
    <>
      <SponsoredStepHeader step={1} />
      {isCloseLocked ? <ModalLock /> : null}
      <RentSignatureBody jobState={jobState} extraProps={extraProps} onClose={onClose} />
    </>
  );
}

type RentSignatureBodyProps = Readonly<{
  jobState: SignRawTransactionIntentJobState;
  extraProps: RentSignatureExtraProps;
  onClose: () => void;
}>;

function RentSignatureBody({ jobState, extraProps, onClose }: RentSignatureBodyProps) {
  const { t } = useTranslation();

  switch (jobState.type) {
    case "pending":
    case "device-signature-requested":
      return (
        <Box lx={{ width: "full", alignItems: "center", gap: "s24" }}>
          <DeviceActionContent
            action="continue"
            deviceModelId={jobState.deviceModelId}
            deviceName={extraProps.deviceName}
            title={t("send.newSendFlow.sponsoredRentSignature.title")}
            description={t("send.newSendFlow.sign.description")}
            testID="send-sponsored-rent-signature-prompt"
          />
          {extraProps.termsUrl ? (
            <RentTermsNotice
              providerName={extraProps.providerName}
              termsUrl={extraProps.termsUrl}
            />
          ) : null}
        </Box>
      );
    case "device-streaming":
    case "device-signature-granted":
    case "signed":
      return (
        <View style={styles.loading} testID="send-sponsored-rent-signature-loading">
          <Spinner size={32} color="base" />
        </View>
      );
    case "cancelled":
      return (
        <InfoState
          preset="info"
          size="hug"
          title={t("send.newSendFlow.sponsoredRentSignature.cancelled.title")}
          description={t("send.newSendFlow.sponsoredRentSignature.cancelled.description")}
          primaryCta={{
            label: t("send.newSendFlow.sign.cancelled.close"),
            onPress: onClose,
            testID: "send-sponsored-rent-signature-cancelled-close",
          }}
          secondaryCta={{
            label: t("send.newSendFlow.sign.cancelled.retry"),
            onPress: jobState.retry,
            testID: "send-sponsored-rent-signature-cancelled-retry",
          }}
          testID="send-sponsored-rent-signature-cancelled"
        />
      );
  }
}
