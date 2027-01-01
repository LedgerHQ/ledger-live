/* @flow */
import { TrackScreen } from "@shared/analytics-react";
import React, { useCallback, useState } from "react";
import { StyleSheet } from "react-native";
import { Box, Button, Text } from "@ledgerhq/lumen-ui-rnative";
import {
  getUndelegationPreparation,
  isTransactionRejected,
} from "@ledgerhq/live-common/families/cardano/drep";
import { SyncOneAccountOnMount } from "@ledgerhq/live-common/bridge/react/index";
import type { CardanoAccount } from "@ledgerhq/live-common/families/cardano/types";
import { useAccountScreen } from "LLM/hooks/useAccountScreen";
import SafeAreaView from "~/components/SafeAreaView";
import { useTheme } from "@react-navigation/native";
import ValidateError from "~/components/ValidateError";
import type {
  BaseComposite,
  StackNavigatorNavigation,
  StackNavigatorProps,
} from "~/components/RootNavigator/types/helpers";
import {
  COPY,
  getScreenTrackingProperties,
  getTrackingCategory,
  getTrackingProperties,
} from "./deregistration";
import type { CardanoUndelegationFlowParamList } from "./types";
import type { BaseNavigatorStackParamList } from "~/components/RootNavigator/types/BaseNavigator";
import { ScreenName } from "~/const";
import { useTranslation } from "~/context/Locale";

type Props = BaseComposite<
  StackNavigatorProps<
    CardanoUndelegationFlowParamList,
    ScreenName.CardanoUndelegationValidationError
  >
>;

export default function ValidationError({ navigation, route }: Props) {
  const { colors } = useTheme();
  const onClose = useCallback(() => {
    navigation.getParent<StackNavigatorNavigation<BaseNavigatorStackParamList>>().pop();
  }, [navigation]);

  const { accountId, error, kind = "undelegate", replaceUnknownVote, transaction } = route.params;
  const { prepareKey } = COPY[kind];
  const trackingProperties = getTrackingProperties(kind);
  const isPreparation = transaction?.mode === "voteDelegate";
  const isClaim = transaction?.mode === "claimReward";
  const retry = useCallback(() => {
    if (isPreparation || isClaim) {
      navigation.popTo(ScreenName.CardanoUndelegationSummary, {
        accountId,
        kind,
        replaceUnknownVote,
      });
    } else {
      navigation.goBack();
    }
  }, [accountId, isClaim, isPreparation, kind, navigation, replaceUnknownVote]);

  const { t } = useTranslation();
  const { account } = useAccountScreen(route);
  const isRejectedClaim = isClaim && isTransactionRejected(error);
  // The account may have changed the vote delegation since its last sync.
  const [openedAt] = useState(Date.now);
  const isAwaitingClaimSync =
    isClaim &&
    account?.type === "Account" &&
    (account as CardanoAccount).lastSyncDate.getTime() <= openedAt;
  const canPrepare =
    !isPreparation &&
    !isAwaitingClaimSync &&
    isTransactionRejected(error) &&
    account?.type === "Account" &&
    getUndelegationPreparation(account as CardanoAccount, { replaceUnknownVote: true }) !==
      "notNeeded";
  const onPrepare = useCallback(() => {
    navigation.popTo(ScreenName.CardanoUndelegationSummary, {
      accountId,
      kind,
      replaceUnknownVote: true,
    });
  }, [accountId, kind, navigation]);

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: colors.background }]} edges={["bottom"]}>
      <TrackScreen
        category={getTrackingCategory(kind, isPreparation)}
        name="ValidationError"
        {...getScreenTrackingProperties(kind)}
      />
      {isRejectedClaim ? <SyncOneAccountOnMount priority={100} accountId={accountId} /> : null}
      <ValidateError
        error={error}
        onRetry={retry}
        onClose={onClose}
        eventProperties={trackingProperties}
        primaryButton={
          canPrepare ? (
            <Box lx={{ alignSelf: "stretch", marginTop: "s16", gap: "s16" }}>
              <Text typography="body2" lx={{ color: "base", textAlign: "center" }}>
                {t(`${prepareKey}.rejected`)}
              </Text>
              <Button appearance="gray" size="lg" isFull onPress={onPrepare}>
                {t(`${prepareKey}.title`)}
              </Button>
            </Box>
          ) : null
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
});
