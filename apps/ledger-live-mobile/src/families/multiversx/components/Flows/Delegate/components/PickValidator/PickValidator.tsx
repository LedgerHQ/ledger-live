import { TrackScreen } from "@shared/analytics-react";
import React, { useCallback, useState } from "react";
import { useTranslation, Trans } from "~/context/Locale";
import { useTheme } from "@react-navigation/native";
import { Box, SearchInput, Text } from "@ledgerhq/native-ui";
import { FlatList, View } from "react-native";
import { useAccountBridge } from "@ledgerhq/live-common/bridge/useAccountBridge";
import type { Transaction as MultiversXTransaction } from "@ledgerhq/live-common/families/multiversx/types";

import {
  useMultiversXProviders,
  useSearchValidators,
} from "@ledgerhq/live-common/families/multiversx/react";

import type { onSelectType, PickValidatorPropsType } from "./types";

import { ScreenName } from "~/const";

import Item from "./components/Item";

import styles from "./styles";

/*
 * Handle the component declaration.
 */

const PickValidator = (props: PickValidatorPropsType) => {
  const [search, setSearch] = useState("");

  const { route, navigation } = props;
  const { account, transaction } = route.params;
  const { t } = useTranslation();
  const { colors } = useTheme();
  const bridge = useAccountBridge<MultiversXTransaction>(account);
  const validators = useMultiversXProviders(account.currency.id);

  /*
   * Filter out the providers, by the search query, and disabled them if not enough delegation cap available.
   */
  const providers = useSearchValidators(validators, search);

  /*
   * Upon selecting an item, navigate to the next panel of the stack and pass along the necessary data.
   */

  const onSelect = useCallback(
    (validator: onSelectType["validator"]) => {
      if (validator && transaction) {
        navigation.navigate(ScreenName.MultiversXDelegationValidator, {
          account,
          transaction: bridge.updateTransaction(transaction as MultiversXTransaction, {
            recipient: validator.contract,
          }),
        });
      }
    },
    [navigation, bridge, account, transaction],
  );

  /*
   * Return the rendered component.
   */

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <TrackScreen
        category="DelegationFlow"
        name="SelectValidator"
        flow="stake"
        action="delegate"
        currency="MultiversX"
      />

      <Box mx={6} mt={3} mb={4}>
        <SearchInput
          returnKeyType="search"
          maxLength={50}
          onChange={setSearch}
          placeholder={t("common.search")}
          value={search}
          numberOfLines={1}
          testID="delegation-search-pool-input"
        />
      </Box>

      <View style={styles.header}>
        <View style={styles.validatorHead}>
          <Text
            style={styles.validatorHeadText}
            color="smoke"
            numberOfLines={1}
            fontWeight="semiBold"
          >
            <Trans i18nKey="delegation.validator" />
          </Text>

          <View style={styles.validatorHeadContainer}>
            <Text
              style={styles.validatorHeadText}
              color="smoke"
              numberOfLines={1}
              fontWeight="semiBold"
            >
              <Trans i18nKey="elrond.delegation.totalStake" />
            </Text>
          </View>
        </View>
      </View>

      <FlatList
        contentContainerStyle={styles.list}
        data={providers}
        keyExtractor={validator => validator.contract}
        renderItem={props => <Item account={account} onSelect={onSelect} {...props} />}
      />
    </View>
  );
};

export default PickValidator;
