import { TrackScreen } from "@shared/analytics-react";
import React from "react";
import AssetsListView from "LLM/features/Assets/components/AssetsListView";
import { ScreenName } from "~/const";

import { StackNavigatorProps } from "~/components/RootNavigator/types/helpers";
import SafeAreaView from "~/components/SafeAreaView";
import { Box, Text } from "@ledgerhq/lumen-ui-rnative";
import { Refresh } from "@ledgerhq/lumen-ui-rnative/symbols";
import { AssetsListNavigator } from "./types";
import { useTranslation } from "~/context/Locale";
import { useSelector } from "~/context/hooks";
import { hasNoAccountsSelector, isUpToDateSelector } from "~/reducers/accounts";
import { useGlobalSyncState } from "@ledgerhq/live-common/bridge/react/useGlobalSyncState";
import Spinning from "~/components/Spinning";
import { parseBoolean } from "LLM/utils/parseBoolean";
import AccountsEmptyList from "LLM/components/EmptyList/AccountsEmptyList";

type Props = StackNavigatorProps<AssetsListNavigator, ScreenName.AssetsList>;

export default function AssetsList({ route }: Props) {
  const { params } = route;
  const { t } = useTranslation();
  const hasNoAccount = useSelector(hasNoAccountsSelector);

  const showHeader =
    (params?.showHeader ? parseBoolean(params?.showHeader) : false) && !hasNoAccount;
  const isSyncEnabled = params?.isSyncEnabled ? parseBoolean(params?.isSyncEnabled) : false;
  const sourceScreenName = params?.sourceScreenName;

  const isUpToDate = useSelector(isUpToDateSelector);
  const globalSyncState = useGlobalSyncState();
  const syncPending = globalSyncState.pending && !isUpToDate;

  return (
    <>
      <TrackScreen name="Assets" source={sourceScreenName} />
      <SafeAreaView edges={["left", "right", "bottom"]} isFlex style={{ marginHorizontal: 16 }}>
        {showHeader && (
          <Text typography="heading2SemiBold" lx={{ color: "base", paddingVertical: "s2" }}>
            {t("assets.title")}
          </Text>
        )}
        {syncPending && (
          <Box lx={{ flexDirection: "row", alignItems: "center", marginVertical: "s12" }}>
            <Spinning clockwise>
              <Refresh size={20} color="muted" />
            </Spinning>
            <Text typography="body2" lx={{ color: "muted", marginLeft: "s8" }}>
              {t("portfolio.syncPending")}
            </Text>
          </Box>
        )}
        {hasNoAccount ? (
          <AccountsEmptyList sourceScreenName={sourceScreenName} />
        ) : (
          <AssetsListView sourceScreenName={sourceScreenName} isSyncEnabled={isSyncEnabled} />
        )}
      </SafeAreaView>
    </>
  );
}
