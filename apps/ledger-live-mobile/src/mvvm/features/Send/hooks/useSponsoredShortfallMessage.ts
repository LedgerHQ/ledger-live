import { useCallback } from "react";
import { useTranslation } from "~/context/Locale";
import type { SponsoredShortfall } from "@ledgerhq/live-common/flows/send/sponsored/offerAffordability";
import { useSponsoredSend } from "../context/SponsoredSendContext";

/** Says what a sponsored option lacks; `feeTicker` is the asset its rent is paid in. */
export function useSponsoredShortfallMessage(): (
  shortfall: SponsoredShortfall,
  feeTicker: string,
) => string {
  const { t } = useTranslation();
  const { mainAccount, providerName: provider } = useSponsoredSend();
  const nativeTicker = mainAccount?.currency.ticker ?? "";
  return useCallback(
    (shortfall, feeTicker) =>
      shortfall === "native"
        ? t("send.newSendFlow.feePayment.insufficientNativeFunds", {
            nativeCurrency: nativeTicker,
            provider,
          })
        : t("send.newSendFlow.feePayment.insufficientFunds", { feeCurrency: feeTicker, provider }),
    [t, nativeTicker, provider],
  );
}
