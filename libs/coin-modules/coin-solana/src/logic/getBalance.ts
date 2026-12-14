import type { Logger } from "@ledgerhq/coin-module-framework/config";
import { getAssociatedTokenAddressSync } from "@solana/spl-token";
import { PublicKey } from "@solana/web3.js";
import type { Balance } from "@ledgerhq/coin-module-framework/api/index";
import type { SolanaCoinConfig } from "../config";
import type { ChainAPI } from "../network";
import { PARSED_PROGRAMS } from "../network/chain/program/constants";
import type { ParsedOnChainTokenAccount } from "../network/chain/web3";
import { getTokenAccountProgramId } from "../helpers/token";
import type { SolanaTokenProgram } from "../types";
import {
  computeUnstakeReserve,
  getStakeAccounts,
  mapStakeAccountToFrameworkStake,
  type StakeAccount,
} from "./getStakes";

export async function getBalance(
  logger: Logger,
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

  const unstakeReserve = await computeUnstakeReserve(logger, api, config, address, stakeAccounts);

  const balanceLamportBigInt = BigInt(balanceLamports);
  const rawLocked = BigInt(rentExemptMin) + BigInt(unstakeReserve);
  const nativeBalance: Balance = {
    value: balanceLamportBigInt,
    asset: { type: "native" },
    locked: rawLocked > balanceLamportBigInt ? balanceLamportBigInt : rawLocked,
  };

  const stakeBalances = mapStakeAccountsToBalances(stakeAccounts, address, epoch);

  const splBalances = mapTokenAccountsToBalances(
    splTokenAccounts,
    PARSED_PROGRAMS.SPL_TOKEN,
    address,
  );
  const token2022Balances = mapTokenAccountsToBalances(
    token2022Accounts,
    PARSED_PROGRAMS.SPL_TOKEN_2022,
    address,
  );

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

function mapTokenAccountsToBalances(
  accounts: ReadonlyArray<ParsedOnChainTokenAccount>,
  tokenProgram: SolanaTokenProgram,
  ownerAddress: string,
): Balance[] {
  const owner = new PublicKey(ownerAddress);
  const programId = getTokenAccountProgramId(tokenProgram);

  return accounts.flatMap(({ pubkey, account }) => {
    const { mint, tokenAmount, state } = account.data.parsed.info;
    const associatedAddress = getAssociatedTokenAddressSync(
      new PublicKey(mint),
      owner,
      undefined,
      programId,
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
  });
}
