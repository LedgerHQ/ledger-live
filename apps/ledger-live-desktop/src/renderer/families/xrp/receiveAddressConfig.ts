import type { GetReceiveFamilyConfig } from "@features/flow-receive";
import { getXrpEnabledTokenStandards } from "@ledgerhq/live-common/families/xrp/config";

export const receiveAddressConfig: GetReceiveFamilyConfig = ({ asset }) => {
  if (asset.type === "CryptoCurrency" && getXrpEnabledTokenStandards(asset.id).length > 0) {
    return { notices: ["xrpAddToken"] };
  }

  return {};
};
