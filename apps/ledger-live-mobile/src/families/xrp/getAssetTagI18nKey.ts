import { isFrozenToken } from "@ledgerhq/live-common/families/xrp/tokens";
import type { GetAssetTagI18nKey } from "LLM/utils/familyAccountSlots";

const getAssetTagI18nKey: GetAssetTagI18nKey = (account, parentAccount) => {
  return isFrozenToken(account, parentAccount) ? "xrp.manageAssets.frozenTag" : undefined;
};

export default getAssetTagI18nKey;
