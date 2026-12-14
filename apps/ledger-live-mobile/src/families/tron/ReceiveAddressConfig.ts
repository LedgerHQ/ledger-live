import type { GetReceiveFamilyConfig } from "@features/flow-receive";

const receiveAddressConfig: GetReceiveFamilyConfig = ({ asset, accountExistence }) => {
  const receivesNativeAsset = asset.type === "CryptoCurrency";
  const isInactiveAccount = accountExistence?.used === false;
  if (!receivesNativeAsset) return {};
  return isInactiveAccount
    ? { readsAccountExistence: true, notices: ["tronInactiveAccount"] }
    : { readsAccountExistence: true };
};

export default receiveAddressConfig;
