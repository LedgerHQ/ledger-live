import React, { useMemo } from "react";
import { useTranslation } from "react-i18next";
import type { ShowExchangeErrorIntentJobState } from "@ledgerhq/live-common/exchange/intents/index";
import { getProviderName } from "@ledgerhq/live-common/exchange/swap/utils/index";
import { setTrackingSource, track } from "@shared/analytics";
import { TrackScreen } from "@shared/analytics-react";
import { InfoState } from "@shared/ui-info-state";
import { useExportLogs } from "LLD/hooks/useExportLogs";
import { urls } from "~/config/urls";
import { openURL } from "~/renderer/linking";
import { useGetSwapTrackingProperties } from "~/renderer/screens/exchange/Swap2/utils";
import { getExchangeErrorPresentation } from "../errors/getExchangeErrorPresentation";
import { getIncompatibility, type NanoSIncompatibility } from "../errors/incompatibleDevice";

const incompatibilityPage = "Swap Nano S Incompatibility";

function IncompatibleDevice({
  details: { reason, sourceCurrencyId, targetCurrencyId },
  onClose,
}: Readonly<{ details: NanoSIncompatibility; onClose: () => void }>) {
  const { t } = useTranslation();
  const provider = reason.variant === "provider" ? reason.provider : undefined;
  const values = { provider: provider && (getProviderName(provider) || provider) };
  const tracking = {
    flow: "swap",
    deviceModel: "nanoS",
    variant: reason.variant,
    ...(provider && { provider }),
    ...(sourceCurrencyId && { sourceCurrency: sourceCurrencyId }),
    ...(targetCurrencyId && { targetCurrency: targetCurrencyId }),
  };
  const trackButton = (button: string) =>
    track("button_clicked", { button, page: incompatibilityPage, ...tracking });

  return (
    <>
      <TrackScreen category={incompatibilityPage} refreshSource={false} {...tracking} />
      <InfoState
        preset="info"
        size="hug"
        testID="wallet-api-exchange-incompatible-device"
        title={
          reason.variant === "currency" ? t(reason.keys.title) : t("swap.wrongDevice.title", values)
        }
        description={
          reason.variant === "currency"
            ? t(reason.keys.description)
            : t("swap.wrongDevice.description", values)
        }
        primaryCta={{
          label: t("swap.wrongDevice.cta"),
          onPress: () => {
            trackButton("explore_compatible_devices");
            openURL(urls.exploreLedgerDevices);
          },
        }}
        secondaryCta={{
          label: t("swap.wrongDevice.changeProvider"),
          onPress: () => {
            trackButton("swap_with_another_provider");
            setTrackingSource("device action open swap button");
            onClose();
          },
        }}
      />
    </>
  );
}

function ExchangeFailure({ error, onClose }: Readonly<{ error: Error; onClose: () => void }>) {
  const { t } = useTranslation();
  const { handleExportLogs } = useExportLogs();
  const swapTracking = useGetSwapTrackingProperties();
  const { title, description, swapCode, correlationId, tracking } = useMemo(
    () => getExchangeErrorPresentation(error, t),
    [error, t],
  );
  return (
    <>
      <TrackScreen category="Swap" name="Webview error drawer" {...swapTracking} {...tracking} />
      <InfoState
        preset="error"
        size="hug"
        title={title}
        description={description}
        banner={
          swapCode || correlationId
            ? {
                title: swapCode ? `${t("swap2.webviewErrorDrawer.code")}: ${swapCode}` : undefined,
                description: correlationId
                  ? `${t("swap2.webviewErrorDrawer.correlationId")}: ${correlationId}`
                  : undefined,
              }
            : undefined
        }
        primaryCta={{
          label: t("crash.logs"),
          onPress: () => void handleExportLogs(),
          testID: "wallet-api-exchange-error-save-logs",
        }}
        secondaryCta={{
          label: t("common.close"),
          onPress: onClose,
          testID: "wallet-api-exchange-error-close",
        }}
        testID="wallet-api-exchange-error"
      />
    </>
  );
}

export function ExchangeErrorContent({
  state,
  onClose,
}: Readonly<{ state: ShowExchangeErrorIntentJobState; onClose: () => void }>) {
  const details = getIncompatibility(state);
  if (details) return <IncompatibleDevice details={details} onClose={onClose} />;
  return state.type === "error" ? <ExchangeFailure error={state.error} onClose={onClose} /> : null;
}
