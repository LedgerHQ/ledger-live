import { PublicKey } from "@solana/web3.js";
import type { Balance } from "@ledgerhq/coin-module-framework/api/index";
import type { SolanaCoinConfig } from "../config";
import type { ChainAPI } from "../network";
import { PARSED_PROGRAMS } from "../network/chain/program/constants";
import type { ParsedOnChainTokenAccount } from "../network/chain/web3";
import { findAssociatedTokenAddress } from "../helpers/token";
import type { SolanaTokenProgram } from "../types";
import {
  computeUnstakeReserve,
  getStakeAccounts,
  mapStakeAccountToFrameworkStake,
  type StakeAccount,
} from "./getStakes";

export async function getBalance(
  api: ChainAPI,
  config: SolanaCoinConfig,
  address: string,
  options?: { token2022Enabled?: boolean },
): Promise<Balance[]> {
  const token2022Enabled = options?.token2022Enabled ?? false;

  const [
    balanceLamports,
    rentExemptMin,
    splTokenAccounts,
    token2022Accounts,
    stakeAccounts,
    { epoch },
  ] = await Promise.all([
    api.getBalance(address),
    api.getMinimumBalanceForRentExemption(0),
    api.getParsedTokenAccountsByOwner(address).then(r => r.value),
    token2022Enabled
      ? api.getParsedToken2022AccountsByOwner(address).then(r => r.value)
      : Promise.resolve([]),
    getStakeAccounts(api, address),
    api.getEpochInfo(),
  ]);

  const unstakeReserve = await computeUnstakeReserve(api, config, address, stakeAccounts);

  const rawLocked = rentExemptMin + unstakeReserve;
  const nativeBalance: Balance = {
    value: balanceLamports,
    asset: { type: "native" },
    locked: rawLocked > balanceLamports ? balanceLamports : rawLocked,
  };

  const stakeBalances = mapStakeAccountsToBalances(stakeAccounts, address, epoch);

  const [splBalances, token2022Balances] = await Promise.all([
    mapTokenAccountsToBalances(splTokenAccounts, PARSED_PROGRAMS.SPL_TOKEN, address),
    mapTokenAccountsToBalances(token2022Accounts, PARSED_PROGRAMS.SPL_TOKEN_2022, address),
  ]);

  return [nativeBalance, ...stakeBalances, ...splBalances, ...token2022Balances];
}

function mapStakeAccountsToBalances(
  stakeAccounts: StakeAccount[],
  mainAccountAddress: string,
  epoch: number,
): Balance[] {
  return stakeAccounts.map(stakeAccount => {
    const lamports = BigInt(stakeAccount.account.onChainAcc.account.lamports);
    return {
      value: lamports,
      asset: { type: "native" as const },
      locked: lamports,
      stake: mapStakeAccountToFrameworkStake(stakeAccount, mainAccountAddress, epoch),
    };
  });
}

async function mapTokenAccountsToBalances(
  accounts: ReadonlyArray<ParsedOnChainTokenAccount>,
  tokenProgram: SolanaTokenProgram,
  ownerAddress: string,
): Promise<Balance[]> {
  const owner = new PublicKey(ownerAddress);

  const balances = await Promise.all(
    accounts.map(async ({ pubkey, account }) => {
      const { mint, tokenAmount, state } = account.data.parsed.info;
      const associatedAddress = await findAssociatedTokenAddress(
        new PublicKey(mint),
        owner,
        tokenProgram,
      );
      if (!associatedAddress.equals(pubkey)) return [];

      const value = BigInt(tokenAmount.amount);
      return [
        {
          value,
          asset: {
            type: tokenProgram,
            assetReference: mint,
            assetOwner: ownerAddress,
          },
          ...(state === "frozen" ? { locked: value } : {}),
        },
      ];
    }),
  );

  return balances.flat();
}
