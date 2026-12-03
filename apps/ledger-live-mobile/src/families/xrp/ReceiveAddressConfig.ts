import { getXrpEnabledTokenStandards } from "@ledgerhq/live-common/families/xrp/config";
import type { GetReceiveFamilyConfig } from "@features/flow-receive";

const receiveAddressConfig: GetReceiveFamilyConfig = ({ asset }) => {
  if (asset.type === "CryptoCurrency" && getXrpEnabledTokenStandards(asset.id).length > 0) {
    return { notices: ["xrpAddToken"] };
  }

  return {};
};

export default receiveAddressConfig;
