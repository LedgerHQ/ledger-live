import { useCallback } from "react";
import { Linking } from "react-native";
import type { CosmosAccount } from "@ledgerhq/live-common/families/cosmos/types";
import { getAddressExplorer, getDefaultExplorerView } from "@domain/entity-currency-crypto";

export const useCosmosValidatorLink = (account: CosmosAccount) =>
  useCallback(
    (address: string) => {
      const explorerView = getDefaultExplorerView(account.currency);
      const url = explorerView && getAddressExplorer(explorerView, address);
      if (url) Linking.openURL(url);
    },
    [account.currency],
  );
