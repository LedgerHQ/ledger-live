import { isAutoTokenAssociationEnabled } from "@ledgerhq/live-common/families/hedera/utils";
import type { Account } from "@ledgerhq/types-live";
import type { GetReceiveFamilyConfig } from "@features/flow-receive";

const receiveAddressConfig: GetReceiveFamilyConfig<Account> = ({ asset, legacyAccount }) => {
  const needsAssociationNotice =
    asset.type === "CryptoCurrency" &&
    !!legacyAccount &&
    !isAutoTokenAssociationEnabled(legacyAccount);

  return {
    activationMethod: "association",
    ...(needsAssociationNotice && { notices: ["hederaTokenAssociation"] }),
  };
};

export default receiveAddressConfig;
