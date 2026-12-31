import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { getSwapProvider } from "@ledgerhq/live-common/exchange/providers/swap";
import { getProviderName } from "@ledgerhq/live-common/exchange/swap/utils/index";
import { isExchangeSwap } from "@ledgerhq/live-common/exchange/types";
import type { SwapUiRequest } from "@ledgerhq/live-common/wallet-api/Exchange/uiRequests";
import { track } from "@shared/analytics";
import { openSwapTransactionStatusDialog } from "LLD/features/SwapTransactionStatusDialog/swapTransactionStatusDialog";
import { getExchangeMode } from "LLD/features/WalletApiExchange/utils/getExchangeMode";
import { isSponsoredExchange } from "LLD/features/WalletApiExchange/utils/isSponsoredExchange";
import { useDispatch } from "LLD/hooks/redux";
import { openURL } from "~/renderer/linking";
import {
  useGetSwapTrackingProperties,
  useRedirectToSwapHistory,
} from "~/renderer/screens/exchange/Swap2/utils";

export type ExchangeResultDialogProps = Readonly<{
  request: SwapUiRequest;
  onClose: () => void;
}>;

function useProviderSupport(provider: string | undefined): string | undefined {
  const [support, setSupport] = useState<{ provider: string; url: string }>();
  useEffect(() => {
    if (!provider) return;
    let active = true;
    getSwapProvider(provider).then(
      ({ supportUrl }) => {
        if (active) setSupport({ provider, url: supportUrl });
      },
      () => {
        if (active) setSupport(undefined);
      },
    );
    return () => {
      active = false;
    };
  }, [provider]);
  return support && support.provider === provider ? support.url : undefined;
}

function onFeedback() {
  track("button_clicked", { page: "ModalStep-finished", flow: "swap", button: "FeedbackForm" });
  openURL("https://form.typeform.com/to/FIHc3fk2#source=desktop");
}

export function useExchangeResultDialogViewModel({ request, onClose }: ExchangeResultDialogProps) {
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const redirectToHistory = useRedirectToSwapHistory();
  const swapTracking = useGetSwapTrackingProperties();
  const { exchange, exchangeType, provider } = request;
  const mode = getExchangeMode(exchangeType);
  const swapId = mode === "swap" ? request.swapId : undefined;
  const targetCurrency = isExchangeSwap(exchange) ? exchange.toCurrency.name : undefined;
  const supportUrl = useProviderSupport(swapId ? provider : undefined);
  const namespace = mode === "swap" ? "swap2" : mode;

  function onViewDetails() {
    if (!swapId) return;
    onClose();
    setTimeout(() => {
      redirectToHistory({ swapId });
      dispatch(openSwapTransactionStatusDialog({ swapId, provider }));
    }, 0);
  }

  return {
    title: t(`${namespace}.exchangeDrawer.completed.title`),
    description: t(`${namespace}.exchangeDrawer.completed.description`, { targetCurrency }),
    tracking: {
      category: mode,
      name: "ModalStep-finished",
      sourceCurrency: exchange.fromCurrency.name,
      provider,
      sponsored: isSponsoredExchange(request)?.toString(),
      ...(swapId && {
        ...swapTracking,
        targetCurrency,
        isEmbeddedSwap: request.isEmbeddedSwap?.toString(),
        swapEntryPoint: request.swapEntryPoint,
        sourceCurrencyCategory: request.sourceCurrencyCategory,
        targetCurrencyCategory: request.targetCurrencyCategory,
      }),
    },
    swap: swapId
      ? {
          swapId,
          providerName: getProviderName(provider) || provider,
          onSupport: supportUrl ? () => openURL(supportUrl) : undefined,
          onFeedback,
          onViewDetails,
        }
      : undefined,
    onClose,
  };
}
