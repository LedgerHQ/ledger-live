import React from "react";
import { useTranslation } from "react-i18next";
import type {
  CompleteExchangeIntentJobState,
  ShowExchangeErrorIntentJobState,
  StartExchangeIntentJobState,
} from "@ledgerhq/live-common/exchange/intents/index";
import { ExchangeType } from "@ledgerhq/live-common/wallet-api/handlers/types";
import { Spinner } from "@ledgerhq/lumen-ui-react";
import { InfoState } from "@shared/ui-info-state";
import { DeviceActionContent } from "LLD/components/DeviceActionContent";
import { DeviceBlocker } from "~/renderer/components/DeviceAction/DeviceBlocker";
import { ExchangeErrorContent } from "./ExchangeErrorContent";
import { SwapConfirmation } from "./SwapConfirmation";
import type { ExchangeExtraProps } from "./definitions";

type IntentProps<State> = Readonly<{
  jobState: State | undefined;
  extraProps: ExchangeExtraProps;
  onClose: () => void;
}>;

function ExchangeLoading({ blocked = false }: Readonly<{ blocked?: boolean }>) {
  return (
    <div
      className="flex min-h-320 w-full items-center justify-center"
      data-testid="wallet-api-exchange-loading"
    >
      {blocked && <DeviceBlocker />}
      <Spinner size={32} />
    </div>
  );
}

export function StartExchange({ jobState }: IntentProps<StartExchangeIntentJobState>) {
  return <ExchangeLoading blocked={jobState?.type === "starting"} />;
}

export function ShowExchangeError({
  jobState,
  onClose,
}: IntentProps<ShowExchangeErrorIntentJobState>) {
  return jobState ? (
    <ExchangeErrorContent state={jobState} onClose={onClose} />
  ) : (
    <ExchangeLoading />
  );
}

export function CompleteExchange({
  jobState,
  extraProps,
  onClose,
}: IntentProps<CompleteExchangeIntentJobState>) {
  const { t } = useTranslation();
  switch (jobState?.type) {
    case undefined:
    case "error":
      return <ExchangeLoading />;
    case "preparing":
    case "confirmed":
    case "pending":
    case "device-signature-requested":
    case "device-streaming":
    case "device-signature-granted":
    case "signed":
      return <ExchangeLoading blocked />;
    case "awaiting-confirmation": {
      const { exchangeType, deviceModelId } = jobState;
      const mode = exchangeType === ExchangeType.SELL ? "sell" : "fund";
      return (
        <>
          <DeviceBlocker />
          {exchangeType === ExchangeType.SWAP ? (
            <SwapConfirmation state={jobState} request={extraProps.request} />
          ) : (
            <DeviceActionContent
              action="continue"
              deviceModelId={deviceModelId}
              title={t(`DeviceAction.${mode}.confirm`)}
              description={t(`DeviceAction.${mode}.notice`)}
              testID="wallet-api-exchange-confirm-prompt"
            />
          )}
        </>
      );
    }
    case "refused":
      return (
        <InfoState
          preset="info"
          size="hug"
          title={t("walletApiSignTransaction.sign.cancelled.title")}
          primaryCta={{
            label: t("common.close"),
            onPress: onClose,
            testID: "wallet-api-exchange-refused-close",
          }}
          testID="wallet-api-exchange-refused"
        />
      );
  }
}
