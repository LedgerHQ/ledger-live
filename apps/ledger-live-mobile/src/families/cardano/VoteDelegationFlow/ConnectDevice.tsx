import React, { type ComponentProps, useEffect, useState } from "react";
import { useIsFocused } from "@react-navigation/native";
import { isVoteAlreadyInForce } from "@ledgerhq/live-common/families/cardano/drep";
import type {
  CardanoAccount,
  TransactionStatus,
} from "@ledgerhq/live-common/families/cardano/types";
import type { AccountLike } from "@ledgerhq/types-live";
import { useAccountScreen } from "LLM/hooks/useAccountScreen";
import PreventNativeBack from "~/components/PreventNativeBack";
import type { StackNavigatorProps } from "~/components/RootNavigator/types/helpers";
import { ScreenName } from "~/const";
import SharedConnectDevice from "~/screens/ConnectDevice";
import type { CardanoVoteDelegationFlowParamList, VoteTarget } from "./types";

type Props = StackNavigatorProps<
  CardanoVoteDelegationFlowParamList,
  ScreenName.CardanoVoteDelegationConnectDevice
>;

/** Whether a sync since the review changed what the transaction needs. */
function isReviewOutdated(
  account: AccountLike | null | undefined,
  voteTarget: VoteTarget,
  status: TransactionStatus,
) {
  if (account?.type !== "Account") return false;

  const cardanoAccount = account as CardanoAccount;
  const isKeyRegistered = !!cardanoAccount.cardanoResources.delegation?.status;
  const paysDeposit = status.deposit !== undefined;
  return (
    account.pendingOperations.length > 0 ||
    isKeyRegistered === paysDeposit ||
    isVoteAlreadyInForce(cardanoAccount, voteTarget)
  );
}

function SigningAttempt(props: Props) {
  const { navigation, route } = props;
  const { accountId, voteTarget, dRepName, status } = route.params;
  const { account } = useAccountScreen(route);
  // Read once: the broadcast adds a pending operation while this screen is still mounted.
  const [isOutdated] = useState(() => isReviewOutdated(account, voteTarget, status));

  useEffect(() => {
    if (isOutdated) {
      navigation.popTo(ScreenName.CardanoVoteDelegationReview, {
        accountId,
        voteTarget,
        dRepName,
        hasAccountChanged: true,
      });
    }
  }, [accountId, dRepName, isOutdated, navigation, voteTarget]);

  if (isOutdated) return null;

  // The shared screen lists the param lists of the flows it knows; this one carries the same params.
  const sharedProps = props as unknown as ComponentProps<typeof SharedConnectDevice>;
  return (
    <>
      <PreventNativeBack />
      <SharedConnectDevice {...sharedProps} />
    </>
  );
}

export default function ConnectDevice(props: Props) {
  // Out of focus, another device is being selected: the attempt on this one must stop.
  return useIsFocused() ? <SigningAttempt {...props} /> : null;
}
