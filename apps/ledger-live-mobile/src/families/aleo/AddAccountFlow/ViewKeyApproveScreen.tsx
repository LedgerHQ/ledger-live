import { TrackScreen } from "@shared/analytics-react";
import React, { useCallback, useEffect, useRef, useState } from "react";
import { BackHandler, ScrollView, StyleSheet } from "react-native";
import { useFocusEffect, useNavigation, useRoute } from "@react-navigation/native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import SafeAreaView from "~/components/SafeAreaView";
import { Box, Spinner, Text } from "@ledgerhq/lumen-ui-rnative";
import { Check, Close, Refresh } from "@ledgerhq/lumen-ui-rnative/symbols";
import type { Account, AnyAccountId } from "@ledgerhq/types-live";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { Alert } from "@ledgerhq/native-ui";
import { useTheme } from "styled-components/native";
import {
  useAleoViewKeyApproval,
  buildAccountsWithViewKeys,
} from "@ledgerhq/live-common/families/aleo/react";
import { addAccountsAction } from "@ledgerhq/live-common/account/addAccounts";
import { ScreenName } from "~/const";
import Animation from "~/components/Animation";
import Button from "~/components/wrappedUi/Button";
import { DeviceActionDefaultRendering } from "~/components/DeviceAction";
import type { StackNavigatorProps } from "~/components/RootNavigator/types/helpers";
import { Trans, useTranslation } from "~/context/Locale";
import { getDeviceAnimation, getDeviceAnimationStyles } from "~/helpers/getDeviceAnimation";
import { useAccountName } from "~/reducers/wallet";
import { useSelector, useDispatch } from "~/context/hooks";
import { accountsSelector } from "~/reducers/accounts";
import type { AleoViewKeyFlowParamList } from "./types";
import QuitConfirmationModal from "./QuitConfirmationModal";
import useQuitConfirmation from "./useQuitConfirmation";
import { LEGACY_ADD_ACCOUNT_FLOW } from "~/analytics/addAccountFlow";

type Props = StackNavigatorProps<AleoViewKeyFlowParamList, ScreenName.AleoViewKeyApprove>;

function AccountStatusLabel({
  account,
  fallbackLabel,
}: Readonly<{
  account: Account;
  fallbackLabel: string;
}>) {
  const accountName = useAccountName(account);
  return (
    <Text typography="body2" numberOfLines={1} style={styles.accountLabel} lx={{ color: "base" }}>
      {accountName || fallbackLabel}
    </Text>
  );
}

export default function ViewKeyApproveScreen() {
  const navigation = useNavigation<Props["navigation"]>();
  const route = useRoute<Props["route"]>();
  const { colors, theme } = useTheme();
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const existingAccounts = useSelector(accountsSelector);
  const abortedRef = useRef(false);
  const insets = useSafeAreaInsets();

  const {
    accountsToAdd: allAccountsToAdd,
    currency,
    device,
    onCloseNavigation,
    onSuccess,
    context,
  } = route.params;

  const cryptoCurrency =
    currency.type === "CryptoCurrency"
      ? currency
      : getCryptoCurrencyById(currency.parentCurrencyId);

  // Freeze the device-request list on mount: existingAccounts (a live Redux selector) can
  // get a new reference from background sync, and useAleoViewKeyApproval keys its device
  // transport subscription off selectedAccounts by reference, not content — recomputing it
  // mid-approval would tear down the subscription without restarting it.
  const [accountsToAdd] = useState(() => {
    const accountKey = (a: Account) => `${a.currency.id}:${a.freshAddress}`;
    const existingKeys = new Set(existingAccounts.map(accountKey));
    return allAccountsToAdd.filter(a => !existingKeys.has(accountKey(a)));
  });

  const hasAccountsToAdd = accountsToAdd.length > 0;

  // getViewKeyExec requires at least one selected account, so if every incoming account
  // was already imported, keep the device action from starting by passing device: null.
  const { hookState, payload, request, confirmedAccountIds, rejectedAccountIds } =
    useAleoViewKeyApproval({
      device: hasAccountsToAdd ? device : null,
      selectedAccounts: accountsToAdd,
      currency: cryptoCurrency,
    });

  useEffect(() => {
    if (!hasAccountsToAdd) {
      onCloseNavigation?.();
    }
  }, [hasAccountsToAdd, onCloseNavigation]);

  useFocusEffect(
    useCallback(() => {
      const subscription = BackHandler.addEventListener("hardwareBackPress", () => true);
      return () => subscription.remove();
    }, []),
  );

  const quitConfirmation = useQuitConfirmation({
    onCloseNavigation,
    onConfirm: useCallback(() => {
      abortedRef.current = true;
    }, []),
  });

  const onResult = useCallback(() => {
    if (abortedRef.current) return;
    if (!payload) return;
    const accountsWithViewKeys = buildAccountsWithViewKeys(accountsToAdd, payload);

    if (accountsWithViewKeys.length === 0) {
      abortedRef.current = true;
      const { accountsToAdd: _accountsToAdd, ...noAccountsAddedParams } = route.params;
      navigation.replace(ScreenName.AleoNoAccountsAdded, noAccountsAddedParams);
      return;
    }

    dispatch(
      addAccountsAction({
        existingAccounts,
        scannedAccounts: accountsWithViewKeys,
        selectedIds: accountsWithViewKeys.map(a => a.id),
        renamings: {},
      }),
    );

    onSuccess?.({
      scannedAccounts: accountsWithViewKeys,
      selected: accountsWithViewKeys,
    });

    // Deliberately omit onCloseNavigation here: it's this screen's own `handleClose`
    // (which pops the Aleo sub-navigator), and forwarding it would override
    // AddAccountsSuccess's own initialParams.onCloseNavigation, causing a duplicate
    // pop against an already-popped stack (see AddAccountNavigator.tsx handleClose).
    navigation.getParent()?.navigate(ScreenName.AddAccountsSuccess, {
      currency,
      accountsToAdd: accountsWithViewKeys,
      context,
    });
  }, [
    payload,
    accountsToAdd,
    existingAccounts,
    dispatch,
    navigation,
    route.params,
    currency,
    onSuccess,
    context,
  ]);

  const getAccountStatusIcon = useCallback(
    (index: number, accountId: AnyAccountId) => {
      if (index === hookState.shareProgress.completed && hookState.sharePending) {
        return <Spinner size={16} />;
      }
      if (confirmedAccountIds.has(accountId)) {
        return <Check size={16} color="muted" />;
      }
      if (rejectedAccountIds.has(accountId)) {
        return <Close size={16} color="muted" />;
      }
      return <Refresh size={16} color="muted" />;
    },
    [
      confirmedAccountIds,
      hookState.sharePending,
      hookState.shareProgress.completed,
      rejectedAccountIds,
    ],
  );

  const isRedirecting = !hookState.sharePending && payload !== null;

  const renderApprovalContent = () => {
    if (!hookState.sharePending && !isRedirecting) {
      return null;
    }

    return (
      <Box style={[styles.overlay, { backgroundColor: colors.background.main }]}>
        <ScrollView style={styles.list} contentContainerStyle={styles.contentContainer}>
          <Box style={styles.animationContainer}>
            <Animation
              source={getDeviceAnimation({ modelId: device.modelId, key: "verify", theme })}
              style={getDeviceAnimationStyles(device.modelId)}
            />
          </Box>
          <Text typography="heading3SemiBold" style={styles.title} lx={{ color: "base" }}>
            <Trans i18nKey="aleo.addAccount.stepViewKeyApprove.title" />
          </Text>
          <Text typography="body2" style={styles.description} lx={{ color: "muted" }}>
            <Trans i18nKey="aleo.addAccount.stepViewKeyApprove.description" />
          </Text>
          <Box style={[styles.listContent, { borderColor: colors.opacityDefault.c05 }]}>
            {accountsToAdd.map((account, index) => (
              <Box
                style={[
                  styles.row,
                  {
                    borderTopColor: colors.opacityDefault.c05,
                  },
                ]}
                key={account.id}
              >
                <AccountStatusLabel account={account} fallbackLabel={account.freshAddress} />
                <Box style={styles.statusIcon}>{getAccountStatusIcon(index, account.id)}</Box>
              </Box>
            ))}
          </Box>
          <Alert type="secondary" title={t("aleo.addAccount.stepViewKeyApprove.cancelAlert")} />
        </ScrollView>
        <Box style={[styles.footer, { bottom: insets.bottom + 24 }]}>
          <Button
            type="main"
            outline
            disabled={isRedirecting}
            onPress={quitConfirmation.open}
            event="AleoAddAccountViewKeyApproveCancelAll"
          >
            {isRedirecting
              ? t("aleo.addAccount.stepViewKeyApprove.redirecting")
              : t("aleo.addAccount.stepViewKeyApprove.cancelAllBtn", {
                  count: accountsToAdd.length,
                })}
          </Button>
        </Box>
      </Box>
    );
  };

  return (
    <SafeAreaView
      edges={["bottom"]}
      testID="aleo-view-key-approve-screen"
      style={[styles.root, { backgroundColor: colors.background.main }]}
    >
      <TrackScreen
        category="AleoAddAccountFlow"
        name="View key approve"
        addAccountFlow={LEGACY_ADD_ACCOUNT_FLOW}
      />
      <DeviceActionDefaultRendering
        status={hookState}
        request={request}
        payload={payload}
        device={device}
        onResult={onResult}
      />
      {renderApprovalContent()}
      <QuitConfirmationModal
        isOpened={quitConfirmation.isOpened}
        onClose={quitConfirmation.close}
        onConfirm={quitConfirmation.confirm}
        onModalHide={quitConfirmation.onModalHide}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  overlay: {
    ...StyleSheet.absoluteFill,
    paddingTop: 16,
  },
  contentContainer: {
    paddingHorizontal: 16,
    paddingBottom: 128,
  },
  animationContainer: {
    alignItems: "center",
    justifyContent: "center",
    minHeight: 120,
    marginBottom: 8,
  },
  title: {
    textAlign: "center",
  },
  description: {
    marginTop: 8,
    marginBottom: 16,
    textAlign: "center",
  },
  list: {
    flex: 1,
  },
  listContent: {
    marginTop: 12,
    marginBottom: 24,
    borderBottomWidth: 1,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 18,
    paddingHorizontal: 16,
    borderTopWidth: 1,
  },
  accountLabel: {
    flex: 1,
    marginRight: 12,
  },
  statusIcon: {
    width: 20,
    alignItems: "center",
  },
  footer: {
    position: "absolute",
    left: 16,
    right: 16,
  },
});
