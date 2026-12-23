import { useCallback } from "react";
import { useTranslation } from "react-i18next";
import type { SponsoredFailureShortfall } from "@ledgerhq/live-common/flows/send/sponsored/failure";
import { useSponsoredSend } from "../context/SponsoredSendContext";

/** Says what a sponsored send lacks; `ticker` is the short token's, unused for the native asset. */
export function useSponsoredShortfallMessage(): (
  shortfall: SponsoredFailureShortfall,
  ticker: string,
) => string {
  const { t } = useTranslation();
  const { mainAccount, providerName: provider } = useSponsoredSend();
  const nativeTicker = mainAccount?.currency.ticker ?? "";
  return useCallback(
    (shortfall, ticker) => {
      switch (shortfall) {
        case "native":
          return t("newSendFlow.feePayment.insufficientNativeFunds", {
            nativeCurrency: nativeTicker,
            provider,
          });
        case "sentToken":
          return t("newSendFlow.feePayment.insufficientAmountFunds", { currency: ticker });
        case "feeToken":
          return t("newSendFlow.feePayment.insufficientFunds", { feeCurrency: ticker, provider });
      }
    },
    [t, nativeTicker, provider],
  );
}
