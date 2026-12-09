import type { ParamListBase } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import type { Account } from "@ledgerhq/types-live";
import { hasTokenStandardEnabled, navigateToAddToken } from "./utils";

function addAssetAction(navigation: NativeStackNavigationProp<ParamListBase>, accountId: string) {
  navigateToAddToken(navigation, accountId);
}

addAssetAction.isAvailable = (account: Account) => hasTokenStandardEnabled(account.currency.id);

export default addAssetAction;
