import {
  findOperationDetailsTarget,
  handlers as operationDetailsHandlers,
} from "@features/platform-wallet-api-operation-details";
import { getAccountIdFromWalletAccountId } from "@ledgerhq/live-common/wallet-api/converters";
import type { WalletAPICustomHandlers } from "@ledgerhq/live-common/wallet-api/types";
import { useContext, useMemo } from "react";
import { useStore } from "LLD/hooks/redux";
import { OperationDetails } from "~/renderer/drawers/OperationDetails";
import { context } from "~/renderer/drawers/Provider";
import { flattenAccountsSelector } from "~/renderer/reducers/accounts";

export function useOperationDetailsHandlers() {
  const { setDrawer } = useContext(context);
  const store = useStore();

  return useMemo<WalletAPICustomHandlers>(
    () =>
      operationDetailsHandlers({
        uiHooks: {
          "operationDetails.open": request => {
            // Read at call time: a live app asks right after its broadcast, before any re-render.
            const { accountId, parentId, operation } = findOperationDetailsTarget(request, {
              accounts: flattenAccountsSelector(store.getState()),
              getAccountIdFromWalletAccountId,
            });
            setDrawer(OperationDetails, { operationId: operation.id, accountId, parentId });
          },
        },
      }),
    [setDrawer, store],
  );
}
