import type { AnyAccountId } from "@ledgerhq/types-live";
import { ScreenName } from "~/const";

export type CryptoAddressesNavigator = {
  [ScreenName.CryptoAddresses]: {
    sourceScreenName: ScreenName;
    accountIds?: AnyAccountId[];
    hideAddAccount?: boolean;
  };
};
