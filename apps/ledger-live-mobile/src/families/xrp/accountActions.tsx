import { IconsLegacy } from "@ledgerhq/native-ui";
import type { Account, AccountLike } from "@ledgerhq/types-live";
import { getManagedTokenAccounts, isFrozenToken } from "@ledgerhq/live-common/families/xrp/tokens";
import type { ActionButtonEvent, NavigationParamsType } from "~/components/FabActions";
import { NavigatorName, ScreenName } from "~/const";
import { i18n } from "~/context/Locale";

function getMainActions({ account }: { account: AccountLike }): ActionButtonEvent[] {
  if (account.type !== "Account") return [];
  if (getManagedTokenAccounts(account).length === 0) return [];

  return [
    {
      id: "manage_token",
      label: i18n.t("xrp.manageAssets.cta"),
      Icon: IconsLegacy.SettingsMedium,
      testId: "account-quick-action-button-manage-token",
      eventProperties: {
        button: "manage_token",
        currency: "XRP",
        page: "Account Page",
      },
      navigationParams: [
        NavigatorName.XrpManageTokenFlow,
        {
          screen: ScreenName.XrpManageTokenList,
          params: { accountId: account.id },
        },
      ] satisfies NavigationParamsType,
    },
  ];
}

function getExtraTransferActionParams({
  account,
  parentAccount,
}: {
  account: AccountLike;
  parentAccount?: Account;
}): Partial<ActionButtonEvent> {
  return isFrozenToken(account, parentAccount)
    ? { disabled: true, modalOnDisabledClick: undefined }
    : {};
}

export default {
  getMainActions,
  getExtraSendActionParams: getExtraTransferActionParams,
  getExtraReceiveActionParams: getExtraTransferActionParams,
};
