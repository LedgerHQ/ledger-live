import type { NonAccountString } from "@ledgerhq/types-live";
import { TrackScreen } from "@shared/analytics-react";
import { isMinEarnUiVersion } from "@ledgerhq/live-common/domain/isMinEarnUiVersion";
import { useFeature, useWalletFeaturesConfig } from "@features/platform-feature-flags";
import { useRemoteLiveAppContext } from "@ledgerhq/live-common/platform/providers/RemoteLiveAppProvider/index";
import { LiveAppManifest } from "@ledgerhq/live-common/platform/types";
import { Flex } from "@ledgerhq/native-ui";
import React, { ComponentProps, Fragment, useRef, useCallback, useState } from "react";
import { StyleSheet, View } from "react-native";
import { useSharedValue } from "react-native-reanimated";
import type WebView from "react-native-webview";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import GenericErrorView from "~/components/GenericErrorView";
import { useNavigationBarHeights } from "LLM/hooks/useNavigationBarHeights";
import { EarnWebview } from "../EarnWebview";
import { Wallet40Background } from "LLM/components/Wallet40Background";
import { useTabBarDensityScrollHandler } from "LLM/components/MainTabBar/useTabBarDensityScrollHandler";
import { useTheme as useLumenTheme } from "@ledgerhq/lumen-ui-rnative/styles";
import { computeEarnUiVersion } from "@ledgerhq/live-common/domain/computeEarnUiVersion";
import type { WebviewState } from "~/components/Web3AppWebview/types";
import { useEarnIntentFlowPresentation } from "../useEarnIntentFlowPresentation";
import { shouldDisplayEarnBackgroundCanvas } from "~/components/RootNavigator/getEarnScreenOptions";
import { withInputsInGoToURL } from "../buildEarnGoToURL";

const BACKGROUND_FADE_DISTANCE = 150;

type WebViewScrollHandler = NonNullable<ComponentProps<typeof WebView>["onScroll"]>;

type Props = {
  manifest?: LiveAppManifest;
  inputs?: Record<string, NonAccountString | undefined>;
  isLwm40Enabled?: boolean;
  hideMainNavigator?: boolean;
  appManifestNotFoundError: Error;
  shouldDisplayBackgroundCanvas?: boolean;
};

const styles = StyleSheet.create({
  container: { flex: 1, overflow: "visible" },
  contentContainer: { flex: 1, zIndex: 1 },
});

export const EarnV2Webview = ({
  manifest,
  inputs,
  isLwm40Enabled,
  hideMainNavigator,
  appManifestNotFoundError,
  shouldDisplayBackgroundCanvas,
}: Props) => {
  const { state: remoteLiveAppState } = useRemoteLiveAppContext();
  const insets = useSafeAreaInsets();
  const { theme: lumenTheme } = useLumenTheme();
  const canvasColor = lumenTheme.colors.bg.canvas;
  const { topBarHeight, bottomBarHeight } = useNavigationBarHeights();
  const { shouldDisplayEarnUpselling, shouldDisplayEarnSimulator } =
    useWalletFeaturesConfig("mobile");

  const isSwapToEarnEnabled = useFeature("swapToEarn")?.enabled ?? false;

  const earnUiVersion = useFeature("ptxEarnUi")?.params?.value ?? "v2";

  const computedUiVersion = computeEarnUiVersion({
    baseUiVersion: earnUiVersion,
    shouldDisplayEarnUpselling,
    shouldDisplayEarnSimulator,
  });

  const isPtxUiMinV2 = isMinEarnUiVersion(computedUiVersion, "v2");

  const webviewInputs = withInputsInGoToURL({
    ...inputs,
    safeAreaTop: insets.top.toString(),
    safeAreaBottom: insets.bottom.toString(),
    safeAreaLeft: insets.left.toString(),
    safeAreaRight: insets.right.toString(),
    topNavigationHeightOffset: topBarHeight.toString(),
    bottomNavigationHeightOffset: bottomBarHeight.toString(),
    uiVersion: computedUiVersion,
    lw40enabled: isLwm40Enabled ? "true" : "false",
  });

  const scrollY = useSharedValue(0);
  const updateBackgroundScroll = useCallback<WebViewScrollHandler>(
    event => {
      scrollY.value = event.nativeEvent.contentOffset.y;
    },
    [scrollY],
  );
  const updateTabBarDensity = useTabBarDensityScrollHandler();

  const [webviewUrl, setWebviewUrl] = useState<string | undefined>(undefined);
  const webviewUrlRef = useRef<string | undefined>(undefined);
  const handleWebviewStateChange = useCallback((state: WebviewState) => {
    webviewUrlRef.current = state.url;
    setWebviewUrl(state.url);
  }, []);

  const { intentFlowState } = useEarnIntentFlowPresentation({
    hideMainNavigator,
    webviewUrl,
    webviewUrlRef,
    canvasColor,
    isSwapToEarnEnabled,
  });

  const inIntentFlow = !!hideMainNavigator && intentFlowState !== false;
  const showsBackground = isPtxUiMinV2 && !inIntentFlow;

  const drivesTabBarDensity = !hideMainNavigator && updateTabBarDensity !== undefined;
  const handleScroll = useCallback<WebViewScrollHandler>(
    event => {
      if (showsBackground) updateBackgroundScroll(event);
      if (drivesTabBarDensity) updateTabBarDensity?.(event);
    },
    [showsBackground, drivesTabBarDensity, updateBackgroundScroll, updateTabBarDensity],
  );

  const displayBackgroundCanvas =
    shouldDisplayBackgroundCanvas ??
    shouldDisplayEarnBackgroundCanvas(inputs?.intent, isSwapToEarnEnabled);

  return (
    <View
      testID="earn-screen"
      style={[styles.container, displayBackgroundCanvas && { backgroundColor: canvasColor }]}
    >
      {showsBackground && (
        <Wallet40Background type="earn" scrollY={scrollY} fadeDistance={BACKGROUND_FADE_DISTANCE} />
      )}
      <View style={styles.contentContainer} pointerEvents="box-none">
        {manifest ? (
          <Fragment>
            <TrackScreen category="EarnDashboard" name="Earn" />
            <EarnWebview
              manifest={manifest}
              inputs={webviewInputs}
              isLwm40Enabled={isLwm40Enabled}
              onScroll={showsBackground || drivesTabBarDensity ? handleScroll : undefined}
              onWebviewStateChange={handleWebviewStateChange}
            />
          </Fragment>
        ) : (
          !remoteLiveAppState.isLoading && (
            <Flex flex={1} p={10} justifyContent="center" alignItems="center">
              <GenericErrorView error={appManifestNotFoundError} />
            </Flex>
          )
        )}
      </View>
    </View>
  );
};
