import { TrackScreen } from "@shared/analytics-react";
import invariant from "invariant";
import React, { useCallback, useState } from "react";
import { View, StyleSheet, FlatList, TouchableOpacity } from "react-native";
import SafeAreaView from "~/components/SafeAreaView";
import { Trans } from "~/context/Locale";
import { getMainAccount } from "@ledgerhq/live-common/account/helpers";
import useBridgeTransaction from "@ledgerhq/live-common/bridge/useBridgeTransaction";
import { useAccountBridge } from "@ledgerhq/live-common/bridge/useAccountBridge";
import { useTokensData } from "@features/platform-currencies";
import { extractTokenId } from "@ledgerhq/live-common/families/algorand/tokens";
import type { TokenCurrency } from "@domain/entity-currency-token";
import type { TokenAccount } from "@ledgerhq/types-live";
import { useTheme } from "@react-navigation/native";
import {
  AlgorandAccount,
  AlgorandTransaction,
} from "@ledgerhq/live-common/families/algorand/types";
import { ScreenName } from "~/const";
import LText from "~/components/LText";
import FilteredSearchBar from "~/components/FilteredSearchBar";
import FirstLetterIcon from "~/components/FirstLetterIcon";
import KeyboardView from "~/components/KeyboardView";
import InfoIcon from "~/components/InfoIcon";
import Info from "~/icons/Info";
import QueuedDrawer from "~/components/QueuedDrawer";
import type { StackNavigatorProps } from "~/components/RootNavigator/types/helpers";
import type { AlgorandOptInFlowParamList } from "./types";
import { getEnv } from "@shared/env";
import { useAccountScreen } from "LLM/hooks/useAccountScreen";

const Row = ({
  item,
  onPress,
  onDisabledPress,
  disabled,
}: {
  item: TokenCurrency;
  onPress: () => void;
  onDisabledPress: () => void;
  disabled: boolean;
}) => {
  const { colors } = useTheme();
  const tokenId = extractTokenId(item.id);
  return (
    <TouchableOpacity style={[styles.row]} onPress={disabled ? onDisabledPress : onPress}>
      <FirstLetterIcon
        label={item.name}
        labelStyle={
          disabled
            ? {
                color: colors.grey,
              }
            : {}
        }
      />
      <LText
        semiBold
        style={[
          styles.name,
          disabled
            ? {
                color: colors.grey,
              }
            : {},
        ]}
      >
        {item.name}
      </LText>
      <LText style={styles.ticker} color="grey">
        - {tokenId}
      </LText>
    </TouchableOpacity>
  );
};

const keyExtractor = (token: TokenCurrency) => token.id;

const renderEmptyList = () => (
  <View style={styles.emptySearch}>
    <LText style={styles.emptySearchText}>
      <Trans i18nKey="common.noCryptoFound" />
    </LText>
  </View>
);

type Props = StackNavigatorProps<AlgorandOptInFlowParamList, ScreenName.AlgorandOptInSelectToken>;

export default function DelegationStarted({ navigation, route }: Props) {
  const { colors } = useTheme();
  const { account } = useAccountScreen(route);
  invariant(account, "Account required");
  const mainAccount = getMainAccount(account) as AlgorandAccount;
  const bridge = useAccountBridge<AlgorandTransaction>(mainAccount);
  invariant(mainAccount, "algorand Account required");
  const { transaction } = useBridgeTransaction(bridge, () => {
    const t = bridge.createTransaction(mainAccount);
    return {
      account,
      transaction: bridge.updateTransaction(t, {
        mode: "optIn",
        recipient: mainAccount.freshAddress,
        assetId: null,
        assetReference: "",
        assetOwner: "",
      }),
    };
  });
  const onNext = useCallback(
    (assetId: string) => {
      if (!transaction) return;
      navigation.navigate(ScreenName.AlgorandOptInSelectDevice, {
        ...route.params,
        transaction: bridge.updateTransaction(transaction, {
          assetId,
          assetReference: extractTokenId(assetId),
          assetOwner: mainAccount.freshAddress,
        }),
      });
    },
    [navigation, route.params, bridge, transaction, mainAccount.freshAddress],
  );
  const subAccounts = mainAccount.subAccounts;

  const { data, loadNext } = useTokensData({
    networkFamily: "algorand",
  });

  const options = data?.tokens || [];
  const [infoModalOpen, setInfoModalOpen] = useState(false);
  // @ts-expect-error token is a string and setInfoModalOpen expect a boolean, whut ?
  const openModal = useCallback(token => setInfoModalOpen(token), [setInfoModalOpen]);
  const closeModal = useCallback(() => setInfoModalOpen(false), [setInfoModalOpen]);
  const renderList = useCallback(
    (list: TokenCurrency[]) => (
      <FlatList
        data={list}
        renderItem={({ item }: { item: TokenCurrency }) => (
          <Row
            item={item}
            disabled={(subAccounts || []).some(
              (sub: TokenAccount) =>
                sub.type === "TokenAccount" && sub.token && sub.token.id === item.id,
            )}
            onPress={() => onNext(item.id)}
            onDisabledPress={() => openModal(item.name)}
          />
        )}
        keyExtractor={keyExtractor}
        onEndReached={loadNext}
        onEndReachedThreshold={0.5}
      />
    ),
    [subAccounts, onNext, openModal, loadNext],
  );
  return (
    <SafeAreaView
      edges={["left", "right", "bottom"]}
      style={[
        styles.root,
        {
          backgroundColor: colors.background,
        },
      ]}
    >
      <TrackScreen category="DelegationFlow" name="Started" />
      <KeyboardView style={styles.keyboardView}>
        <View style={styles.searchContainer}>
          <FilteredSearchBar
            renderList={renderList}
            inputWrapperStyle={styles.filteredSearchInputWrapperStyle}
            renderEmptySearch={renderEmptyList}
            keys={getEnv("CRYPTO_ASSET_SEARCH_KEYS")}
            list={options}
          />
        </View>
      </KeyboardView>
      <QueuedDrawer isRequestingToBeOpened={!!infoModalOpen} onClose={closeModal}>
        <View style={styles.modal}>
          <View style={styles.infoIcon}>
            <InfoIcon bg={colors.lightLive}>
              <Info size={30} color={colors.live} />
            </InfoIcon>
          </View>
          <View style={styles.infoRow}>
            <LText style={[styles.warnText, styles.title]} semiBold>
              <Trans i18nKey={`algorand.optIn.flow.steps.selectToken.warning.title`} />
            </LText>
            <LText style={styles.warnText} color="grey">
              <Trans
                i18nKey={`algorand.optIn.flow.steps.selectToken.warning.description`}
                values={{
                  token: infoModalOpen,
                }}
              />
            </LText>
          </View>
        </View>
      </QueuedDrawer>
    </SafeAreaView>
  );
}
const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  keyboardView: {
    flex: 1,
  },
  searchContainer: {
    paddingTop: 16,
    flex: 1,
  },
  filteredSearchInputWrapperStyle: {
    marginHorizontal: 16,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    padding: 16,
  },
  name: {
    marginLeft: 10,
    fontSize: 14,
  },
  ticker: {
    marginLeft: 5,
    fontSize: 12,
  },
  emptySearch: {
    paddingHorizontal: 16,
  },
  emptySearchText: {
    textAlign: "center",
  },
  infoIcon: {
    width: 80,
    marginVertical: 16,
  },
  title: {
    lineHeight: 24,
    fontSize: 16,
  },
  warnText: {
    textAlign: "center",
    fontSize: 14,
    lineHeight: 16,
    marginVertical: 8,
  },
  infoRow: {
    paddingHorizontal: 16,
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
  },
  modal: {
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
  },
});
