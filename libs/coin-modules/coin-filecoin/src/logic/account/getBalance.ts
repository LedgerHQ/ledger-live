import type { Balance } from "@ledgerhq/coin-module-framework/api/index";
import { getCryptoAssetsStore } from "@ledgerhq/ledger-wallet-framework/cryptoAssetsStore";
import { log } from "@ledgerhq/logs";
import {
  fetchBalances,
  fetchERC20TokenBalance,
  fetchERC20TransactionsWithPages,
} from "../../network/api";
import { getTokenQueryAddress } from "../tokenQueryAddress";

// Returns the native FIL balance, then one entry per ERC-20 contract found in the
// account's transfer history and known to the token registry. A zero balance is
// returned rather than dropped, so a token that went back to zero keeps its account.
export async function getBalance(address: string): Promise<Balance[]> {
  const balanceResponse = await fetchBalances(address);

  const total = BigInt(balanceResponse.total_balance);
  const spendable = BigInt(balanceResponse.spendable_balance);
  const nativeBalance: Balance = {
    value: total,
    asset: { type: "native" },
    // From the spendable balance, as the legacy sync does: locked_balance may be absent.
    locked: total > spendable ? total - spendable : 0n,
  };

  const balances: Balance[] = [nativeBalance];

  const { query } = getTokenQueryAddress(address);
  const transfers = await fetchERC20TransactionsWithPages(query, 0);
  const contracts = new Set(transfers.map(t => t.contract_address.toLowerCase()));

  for (const contractAddr of contracts) {
    const token = await getCryptoAssetsStore().findTokenByAddressInCurrency(
      contractAddr,
      "filecoin",
    );
    if (!token) {
      log("debug", `[getBalance] skipping unknown ERC20 contract ${contractAddr}`);
      continue;
    }

    const asset = { type: "erc20" as const, assetReference: contractAddr, assetOwner: address };
    const rawBalance = await fetchERC20TokenBalance(query, contractAddr);
    balances.push({ value: BigInt(rawBalance), asset });
  }

  return balances;
}
