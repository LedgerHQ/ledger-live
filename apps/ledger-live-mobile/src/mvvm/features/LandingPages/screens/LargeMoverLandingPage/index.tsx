import { TrackScreen } from "@shared/analytics-react";
import { track } from "@shared/analytics";
import { Flex } from "@ledgerhq/native-ui";
import React, { useState, useMemo } from "react";
import { useLargeMover } from "./hooks/useLargeMover";
import getWindowDimensions from "~/logic/getWindowDimensions";
import { LargeMoverCard } from "./components/LargeMoverCard";
import { LandingPagesNavigatorParamList } from "~/components/RootNavigator/types/LandingPagesNavigator";
import { ScreenName } from "~/const";
import { StackNavigatorProps } from "~/components/RootNavigator/types/helpers";
import { StickyHeader } from "./components/StickyHeader";
import SafeAreaView from "~/components/SafeAreaView";
import { useTheme } from "styled-components/native";
import { rangeMap } from "./utils";
import { SwiperComponent } from "LLM/components/Swiper/components/Swiper";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { BaseNavigatorStackParamList } from "~/components/RootNavigator/types/BaseNavigator";
import { LoadingIndicator } from "./components/Loading";
import { CardType } from "./types";
import { PAGE_NAME } from "./const";
import { useLargeMoverCurrencies } from "@ledgerhq/live-common/market/hooks/useLargeMoverCurrencies";
import { counterValueCurrencySelector } from "~/reducers/settings";
import { KeysPriceChange } from "@ledgerhq/live-common/market/utils/types";
import { OverlayTutorial } from "./components/OverlayTutorial";
import { useSelector } from "~/context/hooks";
import { tutorialSelector } from "~/reducers/largeMover";

type LargeMoverLandingPageProps = StackNavigatorProps<
  LandingPagesNavigatorParamList,
  ScreenName.LargeMoverLandingPage
>;

type LargeMoverLandingPageViewProps = LargeMoverLandingPageProps & {
  preferDismiss?: boolean;
};

export const LargeMoverLandingPage = ({
  route,
  preferDismiss,
}: Readonly<LargeMoverLandingPageViewProps>) => {
  const { ledgerIds, initialRange = "day" } = route.params;
  const counterValueCurrency = useSelector(counterValueCurrencySelector);

  const [range, setRange] = useState<KeysPriceChange>(rangeMap[initialRange]);

  const { currencies, currenciesIds, loading, isError } = useLargeMover({
    ledgerIds,
  });

  const { markets, isLoading: loadingMarket } = useLargeMoverCurrencies({
    ledgerIds: currenciesIds,
    counterCurrency: counterValueCurrency.ticker,
    isCryptoCountervalue: counterValueCurrency.type === "CryptoCurrency",
  });

  const isLoading = loading || loadingMarket;

  const navigation = useNavigation<NativeStackNavigationProp<BaseNavigatorStackParamList>>();

  const { colors } = useTheme();
  const height = getWindowDimensions().height * 0.78;
  const [currentIndex, setCurrentIndex] = useState(0);
  const showOverlay = useSelector(tutorialSelector);
  const handleSwipe = (newIndex: number) => {
    const fromCurrency = currencies?.cryptoOrTokenCurrencies?.[currenciesWithId[currentIndex].id];
    const toCurrency = currencies?.cryptoOrTokenCurrencies?.[currenciesWithId[newIndex].id];
    const from = fromCurrency?.name;
    const to = toCurrency?.name;

    track("large_mover_swipe", {
      page: PAGE_NAME,
      button: "Swipe",
      from,
      to,
    });

    setCurrentIndex(newIndex);
  };
  const currenciesWithId = useMemo(() => {
    if (!currencies?.cryptoOrTokenCurrencies) return [];

    const marketByLedgerId = new Map(markets.map(({ ledgerId, market }) => [ledgerId, market]));

    return currenciesIds.flatMap((currencyId, index) => {
      const currency = currencies.cryptoOrTokenCurrencies[currencyId];
      const marketData = marketByLedgerId.get(currencyId);

      if (!currency || !marketData) return [];

      return {
        id: currencyId,
        data: marketData,
        idCard: index,
      };
    });
  }, [currencies?.cryptoOrTokenCurrencies, markets, currenciesIds]);
  const renderCard = (card: CardType, moveBy?: (step: 1 | -1) => void) => {
    if (!card.data) return null;

    const cardIndex = currenciesWithId.findIndex(c => c.id === card.id);
    const currency = currencies?.cryptoOrTokenCurrencies?.[card.id];
    if (!currency) return null;

    return (
      <LargeMoverCard
        ledgerId={card.id}
        counterCurrency={counterValueCurrency.ticker}
        isCryptoCountervalue={counterValueCurrency.type === "CryptoCurrency"}
        data={card.data}
        currency={currency}
        height={height}
        range={range}
        setRange={setRange}
        currentIndex={currentIndex}
        coinPicker={moveBy && { moveBy, position: cardIndex + 1, total: currenciesWithId.length }}
      />
    );
  };

  if (isError) {
    navigation.navigate(ScreenName.MarketList, { top100: true });
  }
  return (
    <>
      {showOverlay && !isLoading && <OverlayTutorial />}
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.neutral.c00, paddingTop: 40 }}>
        <TrackScreen name={PAGE_NAME} initialRange={initialRange} ledgerIds={ledgerIds} />
        <StickyHeader preferDismiss={preferDismiss} />
        <Flex paddingTop={25}>
          {isLoading ? (
            <LoadingIndicator height={height} />
          ) : (
            <Flex>
              <SwiperComponent
                cardContainerStyle={{ justifyContent: "flex-start" }}
                currentIndex={currentIndex}
                onIndexChange={handleSwipe}
                initialCards={currenciesWithId}
                renderCard={renderCard}
              />
            </Flex>
          )}
        </Flex>
      </SafeAreaView>
    </>
  );
};
