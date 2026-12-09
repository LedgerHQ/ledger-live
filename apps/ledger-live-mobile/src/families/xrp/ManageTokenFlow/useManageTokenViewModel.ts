import { useCallback, useState } from "react";
import type { XrpTokenAccount } from "@ledgerhq/live-common/families/xrp/types";
import { getManagedTokenAccounts } from "@ledgerhq/live-common/families/xrp/tokens";
import { useAccountScreen } from "LLM/hooks/useAccountScreen";
import type { BaseComposite, StackNavigatorProps } from "~/components/RootNavigator/types/helpers";
import { ScreenName } from "~/const";
import type { XrpManageTokenFlowParamList } from "./types";

export type Props = BaseComposite<
  StackNavigatorProps<XrpManageTokenFlowParamList, ScreenName.XrpManageTokenList>
>;

export function useManageTokenViewModel({ navigation, route }: Props) {
  const { account: screenAccount } = useAccountScreen(route);
  const [deleting, setDeleting] = useState<XrpTokenAccount>();
  const onDeleteDone = useCallback(() => setDeleting(undefined), []);
  const onDeleteSuccess = useCallback(() => navigation.goBack(), [navigation]);

  const onEdit = useCallback(
    (tokenAccount: XrpTokenAccount) => {
      navigation.navigate(ScreenName.XrpManageTokenSettings, {
        accountId: tokenAccount.id,
        parentId: tokenAccount.parentId,
      });
    },
    [navigation],
  );

  const account = screenAccount?.type === "Account" ? screenAccount : undefined;

  return {
    account,
    deleting,
    onDeleteDone,
    onDeleteSuccess,
    tokenAccounts: account ? getManagedTokenAccounts(account) : [],
    onEdit,
    onDelete: setDeleting,
  };
}
