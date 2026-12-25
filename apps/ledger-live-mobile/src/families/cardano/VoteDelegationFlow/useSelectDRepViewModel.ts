import { useCallback } from "react";
import { useNavigation, useRoute } from "@react-navigation/native";
import invariant from "invariant";
import { isVoteAlreadyInForce, type DRep } from "@ledgerhq/live-common/families/cardano/drep";
import { useDRepList } from "@ledgerhq/live-common/families/cardano/react";
import type { CardanoAccount } from "@ledgerhq/live-common/families/cardano/types";
import { track } from "@shared/analytics";
import { useAccountScreen } from "LLM/hooks/useAccountScreen";
import type { StackNavigatorProps } from "~/components/RootNavigator/types/helpers";
import { ScreenName } from "~/const";
import { VOTE_DELEGATION_TRACKING } from "./analytics";
import type { CardanoVoteDelegationFlowParamList } from "./types";

type Props = StackNavigatorProps<
  CardanoVoteDelegationFlowParamList,
  ScreenName.CardanoVoteDelegationDRep
>;

export function useSelectDRepViewModel() {
  const navigation = useNavigation<Props["navigation"]>();
  const route = useRoute<Props["route"]>();
  const { account } = useAccountScreen(route);
  invariant(account?.type === "Account", "a Cardano account is required");
  const list = useDRepList(account.currency);

  const isCurrent = useCallback(
    ({ dRepId }: DRep) => isVoteAlreadyInForce(account as CardanoAccount, { type: "drep", dRepId }),
    [account],
  );

  const onSelect = useCallback(
    ({ dRepId, name }: DRep) => {
      track("button_clicked2", {
        ...VOTE_DELEGATION_TRACKING,
        page: "Vote delegation DRep",
        button: "Select DRep",
      });
      navigation.navigate(ScreenName.CardanoVoteDelegationReview, {
        accountId: account.id,
        voteTarget: { type: "drep", dRepId },
        dRepName: name,
      });
    },
    [account.id, navigation],
  );

  return { ...list, isCurrent, onSelect };
}
