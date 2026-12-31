import { useCallback } from "react";
import type { PolkadotAccount } from "@ledgerhq/live-common/families/polkadot/types";
import { getAddressExplorer, getDefaultExplorerView } from "@domain/entity-currency-crypto";
import { openURL } from "~/renderer/linking";

export const usePolkadotExplorerLink = (account: PolkadotAccount) =>
  useCallback(
    (address?: string | null) => {
      const explorerView = getDefaultExplorerView(account.currency);
      const url = address && explorerView && getAddressExplorer(explorerView, address);
      if (url) openURL(url);
    },
    [account.currency],
  );
