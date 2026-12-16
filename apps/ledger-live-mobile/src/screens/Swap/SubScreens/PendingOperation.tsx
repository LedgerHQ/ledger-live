import { TrackScreen } from "@shared/analytics-react";
import { track } from "@shared/analytics";
import { CommonActions, useTheme } from "@react-navigation/native";
import React, { useCallback, useEffect, useRef } from "react";
import { Trans, useTranslation } from "~/context/Locale";
import { StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import Button from "~/components/Button";
import LText from "~/components/LText";
import { ScreenName } from "~/const";
import { useDispatch } from "~/context/hooks";
import IconCheck from "~/icons/Check";
import IconClock from "~/icons/Clock";
import { rgba } from "../../../colors";
import { openSwapTransactionStatusDrawer } from "~/reducers/swapTransactionStatusDrawer";
import { useSyncAllAccounts } from "../LiveApp/hooks/useSyncAllAccounts";
import { PendingOperationParamList } from "../types";
import { SWAP_VERSION } from "../utils";
import { NavigationHeaderCloseButton } from "~/components/NavigationHeaderCloseButton";
import {
  handlePendingOperationBeforeRemove,
  hasSwapTabRoute,
  navigateBackToSwapTab,
} from "../navigation/navigateBackToSwapTab";
import { useNotificationsPrompt } from "LLM/features/NotificationsPrompt";

export function PendingOperation({ route, navigation }: PendingOperationParamList) {
  const { colors } = useTheme();
  const dispatch = useDispatch();
  const { swapId, provider, toCurrency, fromCurrency } = route.params.swapOperation;
  const { isEmbeddedSwap, sponsored, sourceCurrencyCategory, targetCurrencyCategory } =
    route.params;
  const syncAccounts = useSyncAllAccounts();
  const supportsSwapTabRoute = hasSwapTabRoute(navigation.getState());
  const { notifyFlowCompleted } = useNotificationsPrompt();
  const allowRemovalRef = useRef(false);
  const completeSwapFlow = useCallback(() => {
    notifyFlowCompleted("swap");
  }, [notifyFlowCompleted]);

  const { t } = useTranslation();

  const navigateToSwapForm = useCallback(() => {
    if (allowRemovalRef.current) return;

    track("button_clicked", {
      button: "SwapCloseSuccess",
      page: ScreenName.SwapPendingOperation,
      swapVersion: SWAP_VERSION,
    });

    allowRemovalRef.current = true;
    completeSwapFlow();
    navigateBackToSwapTab({
      navigation,
    });
  }, [completeSwapFlow, navigation]);

  useEffect(() => {
    const unsubscribe = navigation.addListener("beforeRemove", event => {
      handlePendingOperationBeforeRemove({
        event,
        allowRemovalRef,
        onFlowCompleted: completeSwapFlow,
      });
    });

    return unsubscribe;
  }, [completeSwapFlow, navigation]);

  useEffect(() => {
    navigation.setOptions({
      headerRight: () => <NavigationHeaderCloseButton onPress={navigateToSwapForm} />,
    });
  }, [navigation, navigateToSwapForm]);

  useEffect(() => {
    syncAccounts();
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const onComplete = useCallback(() => {
    if (supportsSwapTabRoute) {
      navigation.dispatch(
        CommonActions.reset({
          index: 1,
          routes: [{ name: ScreenName.SwapTab }, { name: ScreenName.SwapHistory }],
        }),
      );
    } else {
      // In SwapSubScreensNavigator, keep navigation local to avoid resetting with unknown routes.
      navigation.dispatch(
        CommonActions.reset({
          index: 0,
          routes: [{ name: ScreenName.SwapHistory }],
        }),
      );
    }

    dispatch(openSwapTransactionStatusDrawer({ swapId, provider }));
  }, [dispatch, navigation, provider, supportsSwapTabRoute, swapId]);

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: colors.background }]}>
      <TrackScreen
        category="Swap Form"
        name="Confirmation Success"
        providerName={provider}
        targetCurrency={toCurrency?.id}
        sourceCurrency={fromCurrency?.id}
        isEmbeddedSwap={isEmbeddedSwap !== undefined ? String(isEmbeddedSwap) : undefined}
        sponsored={sponsored !== undefined ? String(sponsored) : undefined}
        sourceCurrencyCategory={sourceCurrencyCategory}
        targetCurrencyCategory={targetCurrencyCategory}
        avoidDuplicates={true}
      />
      <View style={styles.wrapper}>
        <View style={styles.content}>
          <View style={[styles.iconWrapper, { backgroundColor: rgba(colors.success, 0.1) }]}>
            <IconCheck color={colors.success} size={20} />
            <View style={[styles.wrapperClock, { backgroundColor: colors.background }]}>
              <IconClock color={colors.grey} size={14} />
            </View>
          </View>
          <LText secondary style={styles.title} testID="swap-success-title">
            <Trans i18nKey={"transfer.swap.pendingOperation.title"} />
          </LText>
          <View style={styles.label}>
            <LText style={styles.swapID} color="grey">
              <Trans i18nKey={"transfer.swap.pendingOperation.label"} />
            </LText>

            <LText style={[styles.swapID]} color="darkBlue">
              {swapId}
            </LText>
          </View>
          <LText style={styles.description} color="grey">
            {toCurrency ? (
              <Trans
                i18nKey={"transfer.swap.pendingOperation.description"}
                values={{ targetCurrency: toCurrency.name }}
              />
            ) : null}
          </LText>
        </View>
      </View>
      <View>
        <Button
          event="SwapDone"
          type="primary"
          title={t("transfer.swap.pendingOperation.cta")}
          onPress={onComplete}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    padding: 16,
    paddingTop: 32,
  },
  wrapper: {
    alignItems: "center",
    justifyContent: "center",
    flex: 1,
  },
  content: {
    alignItems: "center",
    justifyContent: "center",
    flex: 1,
  },
  iconWrapper: {
    height: 50,
    width: 50,
    borderRadius: 50,
    marginBottom: 16,

    alignItems: "center",
    justifyContent: "center",
  },
  wrapperClock: {
    borderRadius: 16,
    position: "absolute",
    bottom: -2,
    right: -2,
    padding: 2,
  },
  title: {
    fontSize: 18,
    lineHeight: 22,
    marginBottom: 16,
  },
  swapID: {
    fontSize: 13,
    padding: 4,
    borderRadius: 4,
    lineHeight: 18,
    height: 26,
    textAlign: "center",
    marginHorizontal: 4,
  },
  description: {
    fontSize: 13,
    lineHeight: 18,
    textAlign: "center",
    marginHorizontal: 30,
    marginVertical: 16,
  },
  label: {
    alignContent: "center",
    justifyContent: "center",
  },
});
