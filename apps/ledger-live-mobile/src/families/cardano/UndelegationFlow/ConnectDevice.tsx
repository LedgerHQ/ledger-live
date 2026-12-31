import React, { type ComponentProps, useCallback, useEffect, useMemo, useState } from "react";
import { useIsFocused } from "@react-navigation/native";
import invariant from "invariant";
import {
  canPrepareUndelegation,
  getUndelegationPreparation,
  getVoteDelegationEffect,
} from "@ledgerhq/live-common/families/cardano/drep";
import type { CardanoAccount } from "@ledgerhq/live-common/families/cardano/types";
import { useAccountScreen } from "LLM/hooks/useAccountScreen";
import { renderLoading } from "~/components/DeviceAction/rendering";
import PreventNativeBack from "~/components/PreventNativeBack";
import type { StackNavigatorProps } from "~/components/RootNavigator/types/helpers";
import { ScreenName } from "~/const";
import { useTranslation } from "~/context/Locale";
import { useSignedTxHandler } from "~/logic/screenTransactionHooks";
import SharedConnectDevice from "~/screens/ConnectDevice";
import type { CardanoUndelegationFlowParamList } from "./types";

type Props = StackNavigatorProps<
  CardanoUndelegationFlowParamList,
  ScreenName.CardanoUndelegationConnectDevice
>;
type SigningResult = Parameters<ReturnType<typeof useSignedTxHandler>>[0];

function SigningAttempt({ navigation, route }: Props) {
  const { t } = useTranslation();
  const { accountId, kind, replaceUnknownVote, reviewed, transaction } = route.params;
  const { account } = useAccountScreen(route);
  invariant(account?.type === "Account", "a Cardano account is required");

  // The transaction is built from the account on mount: it must match what the user reviewed.
  const { delegation } = (account as CardanoAccount).cardanoResources;
  const isReviewUpToDate =
    !!reviewed &&
    !!delegation?.rewards.eq(reviewed.rewards) &&
    (kind === "claimRewards"
      ? // An effective vote delegation needs no preparation, so it does not report pending operations.
        account.pendingOperations.length === 0 &&
        (!!reviewed.isVoteUnknown ||
          getVoteDelegationEffect(account as CardanoAccount) !== "unknown")
      : delegation.poolId === reviewed.poolId);
  const [hasResult, setHasResult] = useState(false);
  const handleResult = useSignedTxHandler({ account, parentAccount: null, transaction });
  const onSuccess = useCallback(
    (result: unknown) => {
      setHasResult(true);
      handleResult(result as SigningResult);
    },
    [handleResult],
  );
  const guardedRoute = useMemo(
    () => ({ ...route, params: { ...route.params, onSuccess } }),
    [onSuccess, route],
  );

  const preparation = getUndelegationPreparation(account as CardanoAccount, { replaceUnknownVote });
  const canSign =
    transaction.mode === "voteDelegate"
      ? canPrepareUndelegation(preparation)
      : preparation === "notNeeded" && isReviewUpToDate;
  const isOutdated = !hasResult && !canSign;

  useEffect(() => {
    if (isOutdated) {
      navigation.popTo(ScreenName.CardanoUndelegationSummary, {
        accountId,
        kind,
        replaceUnknownVote,
      });
    }
  }, [accountId, isOutdated, kind, navigation, replaceUnknownVote]);

  if (isOutdated) return null;

  // The shared screen accepts the props of every flow, not of one route.
  const sharedProps = { navigation, route: guardedRoute } as ComponentProps<
    typeof SharedConnectDevice
  >;
  return hasResult ? (
    <>
      <PreventNativeBack />
      {renderLoading({ t })}
    </>
  ) : (
    <SharedConnectDevice {...sharedProps} />
  );
}

export default function ConnectDevice(props: Props) {
  // Out of focus, another device is being selected: the attempt on this one must stop.
  return useIsFocused() ? <SigningAttempt {...props} /> : null;
}
