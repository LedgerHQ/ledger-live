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
import ValidateError from "~/components/ValidateError";
import { ScreenName } from "~/const";
import { VOTE_DELEGATION_CATEGORY, VOTE_DELEGATION_TRACKING } from "./analytics";
import type { CardanoVoteDelegationFlowParamList } from "./types";

type Props = BaseComposite<
  StackNavigatorProps<
    CardanoVoteDelegationFlowParamList,
    ScreenName.CardanoVoteDelegationValidationError
  >
>;

export default function ValidationError({ navigation, route }: Props) {
  const isFocused = useIsFocused();
  const { accountId, voteTarget, dRepName, error } = route.params;

  const onClose = useCallback(() => {
    navigation.getParent<StackNavigatorNavigation<BaseNavigatorStackParamList>>().pop();
  }, [navigation]);

  // Back to the review, over the device selection: a new attempt needs a new validation.
  const onRetry = useCallback(() => {
    navigation.popTo(ScreenName.CardanoVoteDelegationReview, { accountId, voteTarget, dRepName });
  }, [accountId, dRepName, navigation, voteTarget]);

  return (
    <SafeAreaView edges={["bottom"]} isFlex>
      <TrackScreen
        category={VOTE_DELEGATION_CATEGORY}
        name="ValidationError"
        {...VOTE_DELEGATION_TRACKING}
      />
      {isFocused ? <PreventNativeBack /> : null}
      <ValidateError
        error={error}
        onRetry={onRetry}
        onClose={onClose}
        eventProperties={VOTE_DELEGATION_TRACKING}
      />
    </SafeAreaView>
  );
}
