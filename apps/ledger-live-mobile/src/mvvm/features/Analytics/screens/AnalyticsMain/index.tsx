import { TrackScreen } from "@shared/analytics-react";
import React, { JSX, useMemo } from "react";
import { ScrollView } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Box } from "@ledgerhq/lumen-ui-rnative";
import SafeAreaView from "~/components/SafeAreaView";
import { StackNavigatorProps } from "~/components/RootNavigator/types/helpers";
import { ScreenName } from "~/const";
import { AnalyticsNavigatorParamsList } from "../../types";
import { AssetAllocationBanner } from "./components/AssetAllocationBanner";
import LegacyAssetAllocationBanner from "./components/LegacyAssetAllocationBanner";
import FooterButton from "./components/FooterButton";
import MainGraph from "./components/MainGraph";
import PnlSection from "./components/PnlSection";
import { LumenViewStyle } from "@ledgerhq/lumen-ui-rnative/styles";
import { BOTTOM_GRADIENT_FOOTER_HEIGHT } from "LLM/components/BottomGradientFooter";
import { ANALYTICS_PAGE } from "../../const";
import useAnalyticsMainViewModel from "./useAnalyticsMainViewModel";
import { AccountAnalyticsContent } from "./components/AccountAnalyticsContent";

type Props = StackNavigatorProps<AnalyticsNavigatorParamsList, ScreenName.Analytics>;

export default function AnalyticsMain({ route }: Props): JSX.Element {
  const { params } = route;
  const sourceScreenName = params?.sourceScreenName;
  const { isExchangeEnabled, isAccountAnalyticsEnabled, isAssetAllocationRevampEnabled } =
    useAnalyticsMainViewModel();
  const { bottom } = useSafeAreaInsets();
  const scrollContentStyle = useMemo(
    () => ({
      ...scrollViewContentStyle,
      paddingBottom: isExchangeEnabled ? BOTTOM_GRADIENT_FOOTER_HEIGHT + bottom : bottom,
    }),
    [isExchangeEnabled, bottom],
  );

  return (
    <SafeAreaView edges={["left", "right"]} isFlex>
      <TrackScreen name={ANALYTICS_PAGE} source={sourceScreenName} />
      <Box lx={Container}>
        <ScrollView
          testID="analytics-scroll-view"
          style={scrollViewStyle}
          contentContainerStyle={scrollContentStyle}
        >
          <Box lx={ContentContainer}>
            {isAccountAnalyticsEnabled ? (
              <AccountAnalyticsContent routeKey={route.key} params={params} />
            ) : (
              <>
                <MainGraph />
                <PnlSection />
              </>
            )}
            <Box lx={AssetAllocationBannerContainer}>
              {isAssetAllocationRevampEnabled ? (
                <AssetAllocationBanner />
              ) : (
                <LegacyAssetAllocationBanner />
              )}
            </Box>
          </Box>
        </ScrollView>
        {isExchangeEnabled && <FooterButton />}
      </Box>
    </SafeAreaView>
  );
}

const scrollViewStyle = { flex: 1 } as const;
const scrollViewContentStyle = { flexGrow: 1 } as const;

const FlexContainer: LumenViewStyle = {
  flex: 1,
};

const Container: LumenViewStyle = {
  ...FlexContainer,
  flexDirection: "column",
};

const ContentContainer: LumenViewStyle = {
  ...FlexContainer,
  flexDirection: "column",
  gap: "s16",
  paddingBottom: "s16",
};

const AssetAllocationBannerContainer: LumenViewStyle = {
  ...FlexContainer,
  marginHorizontal: "s16",
};
