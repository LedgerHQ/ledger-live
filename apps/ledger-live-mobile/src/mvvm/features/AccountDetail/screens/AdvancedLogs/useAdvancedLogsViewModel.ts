import { useMemo } from "react";
import { useRoute, type RouteProp } from "@react-navigation/native";
import { AccountIdSchema, accountsSlice } from "@domain/entity-account";
import type {
  AccountSettingsEventHandler,
  AdvancedLogs,
} from "@features/flow-account-detail-settings";
import { useAccountScreen } from "LLM/hooks/useAccountScreen";
import { useAccountSettingsTracking } from "../../hooks/useAccountSettingsTracking";
import { useSelector } from "~/context/hooks";
import type { ScreenName } from "~/const";
import type { AccountDetailNavigatorParamsList } from "../../types";

type AdvancedLogsRoute = RouteProp<
  AccountDetailNavigatorParamsList,
  ScreenName.AccountDetailAdvancedLogs
>;

export type AdvancedLogsViewModel = Readonly<{
  logs: AdvancedLogs | undefined;
  onEvent: AccountSettingsEventHandler;
}>;

const { selectAccountUUIDByLegacyId, selectMaskedAccountDescriptor } = accountsSlice.getSelectors();

export function useAdvancedLogsViewModel(): AdvancedLogsViewModel {
  const route = useRoute<AdvancedLogsRoute>();
  const { account } = useAccountScreen(route);
  const mainAccount = account?.type === "Account" ? account : undefined;
  const { onSettingsEvent } = useAccountSettingsTracking(mainAccount);
  const accountEntries = useSelector(state => state.accountEntries);

  const logs = useMemo(() => {
    if (!mainAccount) return undefined;
    const legacyId = AccountIdSchema.safeParse(mainAccount.id);
    const accountUUID = legacyId.success
      ? selectAccountUUIDByLegacyId(accountEntries, legacyId.data)
      : undefined;
    return (accountUUID && selectMaskedAccountDescriptor(accountEntries, accountUUID)) || {};
  }, [mainAccount, accountEntries]);

  return { logs, onEvent: onSettingsEvent };
}
