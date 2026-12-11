import { fromLegacyAccount } from "../account/accountDescriptor";
import { placeholderAccount } from "../account-data/full-sync/placeholderAccount";

/** What the Ledger Sync accounts module (`bindDescriptorsCtx` of live-wallet) needs to sync descriptors. */
export const accountDescriptorConversions = {
  toDescriptor: fromLegacyAccount,
  toPlaceholderAccount: placeholderAccount,
};
