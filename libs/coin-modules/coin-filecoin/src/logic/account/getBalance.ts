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

  const nativeBalance: Balance = {
    value: BigInt(balanceResponse.total_balance),
    asset: { type: "native" },
    // Use ?? "0" fallback before BigInt conversion — locked_balance may be absent
    locked: BigInt(balanceResponse.locked_balance ?? "0"),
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
    try {
      const rawBalance = await fetchERC20TokenBalance(query, contractAddr);
      balances.push({ value: BigInt(rawBalance), asset });
    } catch (e) {
      log("error", `[getBalance] failed to fetch ERC20 balance for ${contractAddr}`, e);
      // Include zero entry even on error — absence would be misread as "not tracked"
      balances.push({ value: 0n, asset });
    }
  }

  return balances;
}
