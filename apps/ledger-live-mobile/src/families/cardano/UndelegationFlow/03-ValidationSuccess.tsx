/* @flow */
import { TrackScreen } from "@shared/analytics-react";
import React, { useCallback } from "react";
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

  const isPreparation = route.params.transaction?.mode === "voteDelegate";

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <TrackScreen
        category={isPreparation ? "CardanoPrepareUndelegation" : "CardanoUndelegation"}
        name="ValidationSuccess"
      />
      <PreventNativeBack />
      <ValidateSuccess
        onClose={onClose}
        onViewDetails={goToOperationDetails}
        title={
          <Trans
            i18nKey={
              isPreparation
                ? "cardano.undelegation.prepare.success.title"
                : "cardano.undelegation.verificationSuccessTitle"
            }
          />
        }
        description={
          <Trans
            i18nKey={
              isPreparation
                ? "cardano.undelegation.prepare.success.description"
                : "cardano.delegation.flow.steps.verification.success.text"
            }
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
