import type { WalletHandlers } from "@ledgerhq/wallet-api-server";
import { selectMaxSpendableRows } from "@ledgerhq/ledger-wallet-framework/account/balances";
import { getParentAccount } from "../../account";
import { getAccountIdFromWalletAccountId, resolveWalletApiMaxSpendable } from "../converters";
import { toMaxSpendableFilters } from "../maxSpendableFilters";
import type { HandlerDeps } from "./types";

export function createAccountGetMaxSpendableHandler(
  getDeps: () => Pick<HandlerDeps, "accounts">,
): WalletHandlers["account.getMaxSpendable"] {
  return async ({ accountId, pools, private: isPrivate }) => {
    const { accounts } = getDeps();

    const localAccountId = getAccountIdFromWalletAccountId(accountId);
    if (!localAccountId) {
      throw new Error(`accountId ${accountId} unknown`);
    }

    const account = accounts.find(item => item.id === localAccountId);
    if (!account) {
      throw new Error("account not found");
    }

    const parentAccount = getParentAccount(account, accounts);
    const filters = toMaxSpendableFilters({ pools, private: isPrivate });
    // Outside the resolver's catch: an unsupported filter is reported as such to the live app.
    if (filters) selectMaxSpendableRows(account, filters);
    const maxSpendable = await resolveWalletApiMaxSpendable(account, parentAccount, filters);
    if (maxSpendable === undefined) {
      throw new Error("account.getMaxSpendable failed");
    }

    return maxSpendable.toFixed(0);
  };
}
