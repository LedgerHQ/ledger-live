import { isAutoTokenAssociationEnabled } from "@ledgerhq/live-common/families/hedera/utils";
import type { GetReceiveFamilyConfig } from "@features/flow-receive";
import type { HederaAccount } from "@ledgerhq/live-common/families/hedera/types";

export const receiveAddressConfig: GetReceiveFamilyConfig<HederaAccount> = ({
  asset,
  legacyAccount,
}) => {
  const needsAssociationNotice =
    asset.type === "CryptoCurrency" &&
    !!legacyAccount &&
    !isAutoTokenAssociationEnabled(legacyAccount);

  return {
    activationMethod: "association",
    ...(needsAssociationNotice && { notices: ["hederaTokenAssociation"] }),
  };
};
