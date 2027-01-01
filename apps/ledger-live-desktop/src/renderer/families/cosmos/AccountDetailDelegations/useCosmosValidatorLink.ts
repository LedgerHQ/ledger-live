import { useCallback } from "react";
import cosmosBase from "@ledgerhq/live-common/families/cosmos/cosmosBase";
import type { CosmosAccount } from "@ledgerhq/live-common/families/cosmos/types";
import { getAddressExplorer, getDefaultExplorerView } from "@domain/entity-currency-crypto";
import { urls } from "~/config/urls";
import { useLocalizedUrl } from "~/renderer/hooks/useLocalizedUrls";
import { openURL } from "~/renderer/linking";

export const useCosmosValidatorLink = (account: CosmosAccount) => {
  const ledgerValidatorUrl = useLocalizedUrl(urls.ledgerValidator);
  const explorerView = getDefaultExplorerView(account.currency);

  return useCallback(
    (address: string) => {
      if (cosmosBase.COSMOS_FAMILY_LEDGER_VALIDATOR_ADDRESSES.includes(address)) {
        openURL(ledgerValidatorUrl);
        return;
      }
      const url = explorerView && getAddressExplorer(explorerView, address);
      if (url) openURL(url);
    },
    [explorerView, ledgerValidatorUrl],
  );
};
