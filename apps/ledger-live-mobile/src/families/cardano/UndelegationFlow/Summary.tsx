import React, { useLayoutEffect, useState } from "react";
import { useIsFocused } from "@react-navigation/native";
import invariant from "invariant";
import { getUndelegationPreparation } from "@ledgerhq/live-common/families/cardano/drep";
import type { CardanoAccount } from "@ledgerhq/live-common/families/cardano/types";
import { useAccountScreen } from "LLM/hooks/useAccountScreen";
import type { StackNavigatorProps } from "~/components/RootNavigator/types/helpers";
import StepHeader from "~/components/StepHeader";
import type { ScreenName } from "~/const";
import { useTranslation } from "~/context/Locale";
import UndelegationSummary from "./01-Summary";
import PrepareSummary from "./PrepareSummary";
import { COPY } from "./deregistration";
import type { CardanoUndelegationFlowParamList } from "./types";

type Props = StackNavigatorProps<
  CardanoUndelegationFlowParamList,
  ScreenName.CardanoUndelegationSummary
>;

const renderHeaderTitle = (title: string) => () => <StepHeader title={title} />;

export default function Summary(props: Props) {
  const { navigation, route } = props;
  const { t } = useTranslation();
  const { account } = useAccountScreen(route);
  invariant(account?.type === "Account", "a Cardano account is required");

  const { kind = "undelegate", replaceUnknownVote } = route.params;
  const currentPreparation = getUndelegationPreparation(account as CardanoAccount, {
    replaceUnknownVote,
  });
  // Behind the next screens, a new summary would start its own transaction check.
  const isFocused = useIsFocused();
  const [preparation, setPreparation] = useState(currentPreparation);
  if (isFocused && preparation !== currentPreparation) setPreparation(currentPreparation);

  const { titleKey, prepareKey } = COPY[kind];
  const title = t(preparation === "notNeeded" ? titleKey : `${prepareKey}.title`);

  useLayoutEffect(() => {
    navigation.setOptions({ headerTitle: renderHeaderTitle(title) });
  }, [navigation, title]);

  return preparation === "notNeeded" ? (
    <UndelegationSummary {...props} />
  ) : (
    <PrepareSummary account={account as CardanoAccount} preparation={preparation} kind={kind} />
  );
}
