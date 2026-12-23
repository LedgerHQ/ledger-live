import React, { useCallback } from "react";
import { useIsFocused } from "@react-navigation/native";
import { TrackScreen } from "@shared/analytics-react";
import PreventNativeBack from "~/components/PreventNativeBack";
import type { BaseNavigatorStackParamList } from "~/components/RootNavigator/types/BaseNavigator";
import type {
  BaseComposite,
  StackNavigatorNavigation,
  StackNavigatorProps,
} from "~/components/RootNavigator/types/helpers";
import SafeAreaView from "~/components/SafeAreaView";
import ValidateSuccess from "~/components/ValidateSuccess";
import { ScreenName } from "~/const";
import { useTranslation } from "~/context/Locale";
import { VOTE_DELEGATION_CATEGORY, VOTE_DELEGATION_TRACKING } from "./analytics";
import type { CardanoVoteDelegationFlowParamList } from "./types";

type Props = BaseComposite<
  StackNavigatorProps<
    CardanoVoteDelegationFlowParamList,
    ScreenName.CardanoVoteDelegationValidationSuccess
  >
>;

export default function ValidationSuccess({ navigation, route }: Props) {
  const { t } = useTranslation();
  const isFocused = useIsFocused();
  const { accountId, result } = route.params;

  const onClose = useCallback(() => {
    navigation.getParent<StackNavigatorNavigation<BaseNavigatorStackParamList>>().pop();
  }, [navigation]);

  const onViewDetails = useCallback(() => {
    navigation.navigate(ScreenName.OperationDetails, { accountId, operation: result });
  }, [accountId, navigation, result]);

  return (
    <SafeAreaView edges={["top", "left", "right"]} isFlex>
      <TrackScreen
        category={VOTE_DELEGATION_CATEGORY}
        name="ValidationSuccess"
        {...VOTE_DELEGATION_TRACKING}
      />
      {isFocused ? <PreventNativeBack /> : null}
      <ValidateSuccess
        onClose={onClose}
        onViewDetails={onViewDetails}
        title={t("cardano.voteDelegation.flow.success.title")}
        description={t("cardano.voteDelegation.flow.success.description")}
        eventProperties={VOTE_DELEGATION_TRACKING}
      />
    </SafeAreaView>
  );
}
