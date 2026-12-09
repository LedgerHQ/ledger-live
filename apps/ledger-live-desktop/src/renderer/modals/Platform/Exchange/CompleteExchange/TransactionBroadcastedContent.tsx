import React from "react";
import { Trans } from "react-i18next";
import Box from "~/renderer/components/Box";
import { Separator } from "~/renderer/screens/exchange/Swap2/Form/Separator";
import Button from "~/renderer/components/Button";
import SwapCompleted from "~/renderer/screens/exchange/Swap2/Form/ExchangeDrawer/SwapCompleted";
import { useGetSwapTrackingProperties } from "~/renderer/screens/exchange/Swap2/utils";
import { TrackScreen } from "@shared/analytics-react";
import { Currency } from "@domain/entity-currency";
import SellCompleted from "~/renderer/screens/exchange/Sell/SellCompleted";
import { ExchangeMode, ExchangeModeEnum } from "./Body";
import FundCompleted from "~/renderer/screens/exchange/Fund/FundCompleted";

type TransactionBroadcastedContentProps = {
  swapId?: string;
  mode: ExchangeMode;
  provider: string;
  sourceCurrency: Currency;
  targetCurrency?: Currency;
  isEmbeddedSwap?: boolean;
  swapEntryPoint?: string;
  sponsored?: boolean;
  sourceCurrencyCategory?: string[];
  targetCurrencyCategory?: string[];
  onViewDetails: (id: string) => void;
};

export function TransactionBroadcastedContent(props: TransactionBroadcastedContentProps) {
  const {
    swapId,
    provider,
    sourceCurrency,
    targetCurrency,
    isEmbeddedSwap,
    swapEntryPoint,
    sponsored,
    sourceCurrencyCategory,
    targetCurrencyCategory,
    onViewDetails,
    mode,
  } = props;
  const swapDefaultTrack = useGetSwapTrackingProperties();

  return (
    <Box
      height="100%"
      justifyContent="space-between"
      paddingTop={62}
      paddingBottom={15}
      maxWidth={"100%"}
    >
      <TrackScreen
        category={mode}
        name={`ModalStep-finished`}
        sourceCurrency={sourceCurrency?.name}
        targetCurrency={targetCurrency?.name}
        provider={provider}
        isEmbeddedSwap={isEmbeddedSwap !== undefined ? String(isEmbeddedSwap) : undefined}
        swapEntryPoint={swapEntryPoint}
        sponsored={sponsored !== undefined ? String(sponsored) : undefined}
        sourceCurrencyCategory={sourceCurrencyCategory}
        targetCurrencyCategory={targetCurrencyCategory}
        {...(mode === ExchangeModeEnum.Swap && swapId && swapDefaultTrack)}
      />
      {mode === ExchangeModeEnum.Swap && swapId && targetCurrency && (
        <>
          <Box justifyContent="center" flex={1}>
            <SwapCompleted
              swapId={swapId}
              provider={provider}
              targetCurrency={targetCurrency.name}
            />
          </Box>
          <Box flex={0}>
            <Separator noMargin />
            <Box style={{ flexDirection: "row-reverse" }} pt={16}>
              <Button primary onClick={() => swapId && onViewDetails(swapId)}>
                <Trans i18nKey="swap2.exchangeDrawer.completed.seeDetails" />
              </Button>
            </Box>
          </Box>
        </>
      )}
      {mode === ExchangeModeEnum.Sell && sourceCurrency && (
        <Box justifyContent="center" flex={1}>
          <SellCompleted />
        </Box>
      )}
      {mode === ExchangeModeEnum.Fund && sourceCurrency && (
        <Box justifyContent="center" flex={1}>
          <FundCompleted />
        </Box>
      )}
    </Box>
  );
}
