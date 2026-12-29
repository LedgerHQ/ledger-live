/* @flow */
import { TrackScreen } from "@shared/analytics-react";
import { track } from "@shared/analytics";
import React, { useCallback, useEffect } from "react";
import { View, StyleSheet } from "react-native";
import { Trans } from "~/context/Locale";
import { useTheme } from "@react-navigation/native";
import { ScreenName } from "~/const";
import PreventNativeBack from "~/components/PreventNativeBack";
import ValidateSuccess from "~/components/ValidateSuccess";
import type {
  BaseComposite,
  StackNavigatorNavigation,
  StackNavigatorProps,
} from "~/components/RootNavigator/types/helpers";
import { CLAIM_PROPERTIES } from "../claimAnalytics";
import {
  COPY,
  getScreenTrackingProperties,
  getTrackingCategory,
  getTrackingProperties,
} from "./deregistration";
import type { CardanoUndelegationFlowParamList } from "./types";
import type { BaseNavigatorStackParamList } from "~/components/RootNavigator/types/BaseNavigator";
import { useAccountScreen } from "LLM/hooks/useAccountScreen";

type Props = BaseComposite<
  StackNavigatorProps<
    CardanoUndelegationFlowParamList,
    ScreenName.CardanoUndelegationValidationSuccess
  >
>;

export default function ValidationSuccess({ navigation, route }: Props) {
  const { colors } = useTheme();
  const { account } = useAccountScreen(route);

  const onClose = useCallback(() => {
    navigation.getParent<StackNavigatorNavigation<BaseNavigatorStackParamList>>().pop();
  }, [navigation]);

  const goToOperationDetails = useCallback(() => {
    if (!account) return;

    const result = route.params?.result;
    if (!result) return;

    navigation.navigate(ScreenName.OperationDetails, {
      accountId: account.id,
      operation: result,
    });
  }, [account, route.params, navigation]);

  const { kind = "undelegate", transaction } = route.params;
  const isPreparation = transaction?.mode === "voteDelegate";
  const { prepareKey, successTitleKey, successDescriptionKey } = COPY[kind];
  const trackingProperties = getTrackingProperties(kind);
  const isClaimSent = kind === "claimRewards" && !isPreparation;

  useEffect(() => {
    if (isClaimSent) track("claim_rewards_completed", CLAIM_PROPERTIES);
  }, [isClaimSent]);

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <TrackScreen
        category={getTrackingCategory(kind, isPreparation)}
        name="ValidationSuccess"
        {...getScreenTrackingProperties(kind)}
      />
      <PreventNativeBack />
      <ValidateSuccess
        onClose={onClose}
        onViewDetails={goToOperationDetails}
        eventProperties={trackingProperties}
        title={<Trans i18nKey={isPreparation ? `${prepareKey}.success.title` : successTitleKey} />}
        description={
          <Trans
            i18nKey={isPreparation ? `${prepareKey}.success.description` : successDescriptionKey}
          />
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
});
