import React, { type ComponentProps, useCallback, useEffect, useMemo, useState } from "react";
import { useIsFocused } from "@react-navigation/native";
import BigNumber from "bignumber.js";
import invariant from "invariant";
import {
  canPrepareUndelegation,
  getUndelegationPreparation,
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

const getRewards = (account: CardanoAccount): BigNumber =>
  account.cardanoResources.delegation?.rewards ?? new BigNumber(0);

function SigningAttempt({ navigation, route }: Props) {
  const { t } = useTranslation();
  const { accountId, replaceUnknownVote, transaction } = route.params;
  const { account } = useAccountScreen(route);
  invariant(account?.type === "Account", "a Cardano account is required");

  // The device signs for the account as it was on mount, and the withdrawal must match the rewards.
  const rewards = getRewards(account as CardanoAccount);
  const [signedRewards] = useState(rewards);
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
      : preparation === "notNeeded" && rewards.eq(signedRewards);
  const isOutdated = !hasResult && !canSign;

  useEffect(() => {
    if (isOutdated) {
      navigation.popTo(ScreenName.CardanoUndelegationSummary, { accountId, replaceUnknownVote });
    }
  }, [accountId, isOutdated, navigation, replaceUnknownVote]);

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
