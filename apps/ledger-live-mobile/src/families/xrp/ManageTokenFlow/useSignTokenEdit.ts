import { useCallback } from "react";
import type { Account, Operation } from "@ledgerhq/types-live";
import type { Transaction, XrpTokenAccount } from "@ledgerhq/live-common/families/xrp/types";
import type { BaseComposite, StackNavigatorProps } from "~/components/RootNavigator/types/helpers";
import { ScreenName } from "~/const";
import { useSignAndBroadcast } from "../components/SignAndBroadcast/useSignAndBroadcast";
import type { XrpManageTokenFlowParamList } from "./types";

type Navigation = BaseComposite<
  StackNavigatorProps<XrpManageTokenFlowParamList, ScreenName.XrpManageTokenSettings>
>["navigation"];

type Props = Readonly<{
  navigation: Navigation;
  parentAccount: Account;
  tokenAccount: XrpTokenAccount;
  transaction: Transaction | null | undefined;
}>;

export function useSignTokenEdit(props: Props) {
  const { navigation, parentAccount, tokenAccount, transaction } = props;

  const onExit = useCallback(
    (operation: Operation | undefined) => {
      if (!operation) return;

      navigation.popTo(ScreenName.XrpManageTokenList, { accountId: parentAccount.id });
    },
    [navigation, parentAccount.id],
  );

  return useSignAndBroadcast({
    transaction,
    onExit,
    token: tokenAccount.token,
    action: "edit",
    account: parentAccount,
  });
}
