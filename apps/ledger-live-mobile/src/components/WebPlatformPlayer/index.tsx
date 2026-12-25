import type { NonAccountString } from "@ledgerhq/types-live";
import { LiveAppManifest } from "@ledgerhq/live-common/platform/types";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { StyleSheet, BackHandler, Platform } from "react-native";
import SafeAreaView from "~/components/SafeAreaView";
import { useSelector } from "~/context/hooks";

import { useNavigation } from "@react-navigation/native";
import { Flex } from "@ledgerhq/native-ui";
import { CurrentAccountHistDB } from "@ledgerhq/live-common/wallet-api/react/types";
import { handlers as loggerHandlers } from "@ledgerhq/live-common/wallet-api/CustomLogger/server";
import { WebviewAPI, WebviewState } from "../Web3AppWebview/types";

import { Web3AppWebview } from "../Web3AppWebview";
import { RightHeader } from "./RightHeader";
import { BottomBar } from "./BottomBar";
import { RootNavigationComposite, StackNavigatorNavigation } from "../RootNavigator/types/helpers";
import { BaseNavigatorStackParamList } from "../RootNavigator/types/BaseNavigator";
import HeaderTitle from "../HeaderTitle";
import { initialWebviewState } from "../Web3AppWebview/helpers";
import { InfoPanel } from "./InfoPanel";
import { usePTXCustomHandlers } from "../WebPTXPlayer/CustomHandlers";
import { WalletAPICustomHandlers } from "@ledgerhq/live-common/wallet-api/types";
import { useCurrentAccountHistDB } from "~/screens/Platform/v2/hooks";
import { flattenAccountsSelector } from "~/reducers/accounts";
import { useDeeplinkCustomHandlers, useLiveAppModalCustomHandlers } from "./CustomHandlers";
import { useNotificationsPrompt } from "LLM/features/NotificationsPrompt";
import { usePredictionsHandlers } from "LLM/features/Predictions";

type Props = {
  manifest: LiveAppManifest;
  inputs?: Record<string, NonAccountString | undefined>;
};

const WebPlatformPlayer = ({ manifest, inputs }: Props) => {
  const webviewAPIRef = useRef<WebviewAPI>(null);
  const [webviewState, setWebviewState] = useState<WebviewState>(initialWebviewState);
  const [isInfoPanelOpened, setIsInfoPanelOpened] = useState(false);
  const hasBroadcastedWalletApiTransactionRef = useRef(false);
  const { notifyFlowCompleted } = useNotificationsPrompt();

  const navigation =
    useNavigation<RootNavigationComposite<StackNavigatorNavigation<BaseNavigatorStackParamList>>>();

  const [
    currentAccountHistDb,
    setCurrentAccountHistDb,
    currentAccountHistDbLoaded,
  ]: CurrentAccountHistDB = useCurrentAccountHistDB();

  const handleHardwareBackPress = useCallback(() => {
    if (webviewState.canGoBack && webviewAPIRef?.current) {
      webviewAPIRef.current.goBack();
      return true; // prevent default behavior (native navigation)
    }

    return false;
  }, [webviewState.canGoBack, webviewAPIRef]);

  const onWalletApiTransactionBroadcast = useCallback(() => {
    hasBroadcastedWalletApiTransactionRef.current = true;
  }, []);

  useEffect(() => {
    const unsubscribe = navigation.addListener("beforeRemove", () => {
      if (!hasBroadcastedWalletApiTransactionRef.current) return;

      hasBroadcastedWalletApiTransactionRef.current = false;
      notifyFlowCompleted("dapp_complete");
    });

    return () => {
      unsubscribe();
    };
  }, [navigation, notifyFlowCompleted]);

  useEffect(() => {
    if (Platform.OS === "android") {
      const subscription = BackHandler.addEventListener(
        "hardwareBackPress",
        handleHardwareBackPress,
      );

      return () => {
        subscription.remove();
      };
    }
  }, [handleHardwareBackPress]);

  useEffect(() => {
    navigation.setOptions({
      headerTitleAlign: "left",
      headerLeft: () => null,
      headerTitle: () => (
        <Flex justifyContent={"center"} flex={1}>
          <HeaderTitle color="neutral.c70"> {manifest.homepageUrl}</HeaderTitle>
        </Flex>
      ),
      headerRight: () => (
        <RightHeader
          webviewAPIRef={webviewAPIRef}
          webviewState={webviewState}
          handlePressInfo={() => setIsInfoPanelOpened(true)}
        />
      ),
      headerShown: true,
    });
  }, [manifest, navigation, webviewState]);

  const accounts = useSelector(flattenAccountsSelector);
  const customPTXHandlers = usePTXCustomHandlers(manifest, accounts);
  const customDeeplinkHandlers = useDeeplinkCustomHandlers();
  const customLiveAppModalHandlers = useLiveAppModalCustomHandlers(manifest);
  const customPredictionsHandlers = usePredictionsHandlers();

  const customHandlers = useMemo<WalletAPICustomHandlers>(() => {
    return {
      ...loggerHandlers,
      ...customPTXHandlers,
      ...customDeeplinkHandlers,
      ...customLiveAppModalHandlers,
      ...customPredictionsHandlers,
    };
  }, [
    customPTXHandlers,
    customDeeplinkHandlers,
    customLiveAppModalHandlers,
    customPredictionsHandlers,
  ]);

  return (
    <SafeAreaView edges={["left", "right", "bottom"]} style={[styles.root]}>
      <Web3AppWebview
        ref={webviewAPIRef}
        manifest={manifest}
        currentAccountHistDb={currentAccountHistDb}
        setCurrentAccountHistDb={setCurrentAccountHistDb}
        currentAccountHistDbLoaded={currentAccountHistDbLoaded}
        inputs={inputs}
        onStateChange={setWebviewState}
        customHandlers={customHandlers}
        onWalletApiTransactionBroadcast={onWalletApiTransactionBroadcast}
      />
      <BottomBar
        manifest={manifest}
        setCurrentAccountHistDb={setCurrentAccountHistDb}
        webviewAPIRef={webviewAPIRef}
        webviewState={webviewState}
      />
      <InfoPanel
        name={manifest.name}
        icon={manifest.icon}
        url={manifest.homepageUrl}
        uri={webviewState.url.toString()}
        description={manifest.content.description}
        isOpened={isInfoPanelOpened}
        setIsOpened={setIsInfoPanelOpened}
      />
    </SafeAreaView>
  );
};

export default WebPlatformPlayer;

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  headerRight: {
    display: "flex",
    flexDirection: "row",
    paddingRight: 8,
  },
  buttons: {
    paddingVertical: 8,
    paddingHorizontal: 8,
  },
});
