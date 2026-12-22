import { useCallback } from "react";
import { useNavigation, useRoute } from "@react-navigation/native";
import invariant from "invariant";
import { getCurrentVoteDelegation } from "@ledgerhq/live-common/families/cardano/drep";
import type { CardanoAccount } from "@ledgerhq/live-common/families/cardano/types";
import { track } from "@shared/analytics";
import { useAccountScreen } from "LLM/hooks/useAccountScreen";
import type { StackNavigatorProps } from "~/components/RootNavigator/types/helpers";
import { ScreenName } from "~/const";
import { useTranslation } from "~/context/Locale";
import { VOTE_DELEGATION_TRACKING } from "./analytics";
import type { CardanoVoteDelegationFlowParamList, PresetVoteTarget } from "./types";

type Props = StackNavigatorProps<
  CardanoVoteDelegationFlowParamList,
  ScreenName.CardanoVoteDelegationTarget
>;

const PRESETS: readonly PresetVoteTarget["type"][] = ["abstain", "noConfidence"];

export function useTargetViewModel() {
  const { t } = useTranslation();
  const navigation = useNavigation<Props["navigation"]>();
  const route = useRoute<Props["route"]>();
  const { account } = useAccountScreen(route);
  invariant(account?.type === "Account", "a Cardano account is required");

  const { delegation } = (account as CardanoAccount).cardanoResources;
  const current = getCurrentVoteDelegation(delegation).type;

  const onSelect = useCallback(
    (type: PresetVoteTarget["type"]) => {
      track("button_clicked2", {
        ...VOTE_DELEGATION_TRACKING,
        page: "Vote delegation target",
        button: type,
      });
      navigation.navigate(ScreenName.CardanoVoteDelegationReview, {
        accountId: account.id,
        voteTarget: { type },
      });
    },
    [account.id, navigation],
  );

  return {
    targets: PRESETS.map(type => ({
      type,
      title: t(`cardano.voteTarget.${type}`),
      description: t(`cardano.voteDelegation.${type}Details`),
      isCurrent: type === current,
    })),
    onSelect,
  };
}
