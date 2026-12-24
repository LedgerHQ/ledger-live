import { useCallback } from "react";
import { useNavigation, useRoute } from "@react-navigation/native";
import invariant from "invariant";
import {
  getCurrentVoteDelegation,
  isVoteAlreadyInForce,
} from "@ledgerhq/live-common/families/cardano/drep";
import type { CardanoAccount } from "@ledgerhq/live-common/families/cardano/types";
import { track } from "@shared/analytics";
import { useAccountScreen } from "LLM/hooks/useAccountScreen";
import type { StackNavigatorProps } from "~/components/RootNavigator/types/helpers";
import { ScreenName } from "~/const";
import { useTranslation } from "~/context/Locale";
import { VOTE_DELEGATION_TRACKING } from "./analytics";
import type { CardanoVoteDelegationFlowParamList, VoteTarget } from "./types";

type Props = StackNavigatorProps<
  CardanoVoteDelegationFlowParamList,
  ScreenName.CardanoVoteDelegationTarget
>;

type PresetType = Exclude<VoteTarget["type"], "drep">;

const PRESETS: readonly PresetType[] = ["abstain", "noConfidence"];

const trackTarget = (button: VoteTarget["type"]) =>
  track("button_clicked2", {
    ...VOTE_DELEGATION_TRACKING,
    page: "Vote delegation target",
    button,
  });

export function useTargetViewModel() {
  const { t } = useTranslation();
  const navigation = useNavigation<Props["navigation"]>();
  const route = useRoute<Props["route"]>();
  const { account } = useAccountScreen(route);
  invariant(account?.type === "Account", "a Cardano account is required");

  const cardanoAccount = account as CardanoAccount;
  const current = getCurrentVoteDelegation(cardanoAccount.cardanoResources.delegation);

  const onSelect = useCallback(
    (type: PresetType) => {
      trackTarget(type);
      navigation.navigate(ScreenName.CardanoVoteDelegationReview, {
        accountId: account.id,
        voteTarget: { type },
      });
    },
    [account.id, navigation],
  );

  const onSelectDRep = useCallback(() => {
    trackTarget("drep");
    navigation.navigate(ScreenName.CardanoVoteDelegationDRep, { accountId: account.id });
  }, [account.id, navigation]);

  return {
    targets: PRESETS.map(type => ({
      type,
      title: t(`cardano.voteTarget.${type}`),
      description: t(`cardano.voteDelegation.${type}Details`),
      isCurrent: type === current.type,
    })),
    onSelect,
    isDRepCurrent: current.type === "drep" && isVoteAlreadyInForce(cardanoAccount, current),
    onSelectDRep,
  };
}
