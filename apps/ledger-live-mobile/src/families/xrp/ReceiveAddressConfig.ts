import type { GetReceiveFamilyConfig } from "@features/flow-receive";
import { hasTokenStandardEnabled } from "./utils";

const receiveAddressConfig: GetReceiveFamilyConfig = ({ asset }) => {
  if (asset.type === "CryptoCurrency" && hasTokenStandardEnabled(asset.id)) {
    return { notices: ["xrpAddToken"] };
  }

  return {};
};

export default receiveAddressConfig;
