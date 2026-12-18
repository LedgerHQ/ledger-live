import type { GetReceiveFamilyConfig } from "@features/flow-receive";

const receiveAddressConfig: GetReceiveFamilyConfig = ({ asset, receive }) => {
  const needsAssociationNotice =
    asset.type === "CryptoCurrency" && receive?.isAutoTokenAssociationEnabled === false;

  return {
    activationMethod: "association",
    ...(needsAssociationNotice && { notices: ["hederaTokenAssociation"] }),
  };
};

export default receiveAddressConfig;
