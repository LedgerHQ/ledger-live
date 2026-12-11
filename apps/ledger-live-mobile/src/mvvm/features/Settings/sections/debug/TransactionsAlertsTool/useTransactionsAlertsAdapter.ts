import { useMemo } from "react";
import { userIdSelector } from "@domain/entity-client-identity";
import type { TransactionsAlertsToolProps } from "@features/flow-settings-debug/native";
import { useFeature } from "@features/platform-feature-flags";
import { getSupportedChainsAccounts } from "@ledgerhq/live-common/transactionsAlerts/index";
import type { ChainwatchAccount, ChainwatchNetwork } from "@ledgerhq/types-live";
import { useSelector } from "~/context/hooks";
import { notificationsSelector } from "~/reducers/settings";

const REDACTED_EQUIPMENT = "[redacted]";

/** Chainwatch registers each target under the user id, which must not reach the tool. */
function redactEquipment(account: ChainwatchAccount | undefined) {
  return (
    account && {
      ...account,
      targets: account.targets?.map(target => ({ ...target, equipment: REDACTED_EQUIPMENT })),
    }
  );
}

export function useTransactionsAlertsAdapter(): TransactionsAlertsToolProps {
  const feature = useFeature("transactionsAlerts");
  const notifications = useSelector(notificationsSelector);
  const userId = useSelector(userIdSelector);
  const chainwatchBaseUrl = feature?.params?.chainwatchBaseUrl;
  const networks: ChainwatchNetwork[] = useMemo(
    () => feature?.params?.networks || [],
    [feature?.params],
  );

  const fetchChains = useMemo(() => {
    if (!chainwatchBaseUrl) return undefined;
    return async () => {
      const accounts = await getSupportedChainsAccounts(
        userId.exportUserIdForChainwatch(),
        chainwatchBaseUrl,
        networks,
      );
      return networks.map(({ ledgerLiveId }, index) => ({
        id: ledgerLiveId,
        account: redactEquipment(accounts[index]),
      }));
    };
  }, [chainwatchBaseUrl, networks, userId]);

  return {
    isFeatureEnabled: Boolean(feature?.enabled),
    isNotificationsEnabled: Boolean(notifications?.transactionsAlertsCategory),
    chainwatchBaseUrl,
    fetchChains,
  };
}
