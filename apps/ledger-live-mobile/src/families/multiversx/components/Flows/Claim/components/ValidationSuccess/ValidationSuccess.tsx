import { TrackScreen } from "@shared/analytics-react";
import React, { useCallback, useMemo } from "react";
import { View } from "react-native";
import { Trans } from "~/context/Locale";
import { useTheme } from "@react-navigation/native";
import { ScreenName } from "~/const";
import PreventNativeBack from "~/components/PreventNativeBack";
import ValidateSuccess from "~/components/ValidateSuccess";
import type { StackNavigatorNavigation } from "~/components/RootNavigator/types/helpers";
import type { BaseNavigatorStackParamList } from "~/components/RootNavigator/types/BaseNavigator";
import type { ValidationSuccessPropsType } from "./types";
import styles from "./styles";
import { useAccountScreen } from "LLM/hooks/useAccountScreen";
import { copyKeys } from "../PickMethod/enums";

/*
 * Handle the component declaration.
 */

const ValidationSuccess = (props: ValidationSuccessPropsType) => {
  const { navigation, route } = props;
  const { params } = route;
  const { transaction, result } = params;

  const { colors } = useTheme();
  const { account } = useAccountScreen(route);

  const parent = useMemo<StackNavigatorNavigation<BaseNavigatorStackParamList>>(
    () => navigation.getParent(),
    [navigation],
  );

  /*
   * Should the validation fail, close all stacks, on callback click.
   */

  const onClose = useCallback(() => {
    if (parent) {
      parent.pop();
    }
  }, [parent]);

  /*
   * Callback taking the user to the operation details panel, on successful operation.
   */

  const goToOperationDetails = useCallback(() => {
    if (!account || !result) {
      return;
    }

    navigation.navigate(ScreenName.OperationDetails, {
      accountId: account.id,
      operation: result,
    });
  }, [account, result, navigation]);

  /*
   * Return the rendered component.
   */

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <TrackScreen
        category="ElrondDelegation"
        name="ValidationSuccess"
        flow="stake"
        action="claim"
        currency="MultiversX"
      />
      <PreventNativeBack />

      <ValidateSuccess
        iconBoxSize={64}
        iconSize={24}
        onClose={onClose}
        onViewDetails={goToOperationDetails}
        title={
          <Trans
            i18nKey={`elrond.claimRewards.flow.steps.verification.success.${copyKeys[transaction.mode]}Success`}
          />
        }
        description={<Trans i18nKey="elrond.claimRewards.flow.steps.verification.success.text" />}
      />
    </View>
  );
};

export default ValidationSuccess;
