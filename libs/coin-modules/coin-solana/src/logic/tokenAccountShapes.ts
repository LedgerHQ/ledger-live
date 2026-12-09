import { PublicKey } from "@solana/web3.js";
import BigNumber from "bignumber.js";
import chunk from "lodash/chunk";
import { findAssociatedTokenAddress } from "../helpers/token";
import type { ChainAPI } from "../network";
import { PARSED_PROGRAMS } from "../network/chain/program/constants";
import { tryParseAsMintAccount } from "../network/chain/account/parser";
import { getTokenAccruedInterestDelta, toTokenAccountWithInfo } from "../network/chain/web3";
import type { ParsedOnChainTokenAccountWithInfo } from "../network/chain/web3";
import type { MintExtensions } from "../network/chain/account/tokenExtensions";
import type { SolanaTokenAccountExtensions } from "../types";
import type { TokenAccountState } from "../network/chain/account/token";

export type TokenAccountShape = {
  state?: TokenAccountState;
  extensions?: SolanaTokenAccountExtensions;
};

export function epochOnce(api: ChainAPI): () => Promise<number> {
  let pending: Promise<number> | undefined;
  return () => (pending ??= api.getEpochInfo().then(({ epoch }) => epoch));
}

export async function getTokenAccountShapes(
  api: ChainAPI,
  address: string,
): Promise<Record<string, TokenAccountShape>> {
  const [splTokenAccounts, token2022Accounts] = await Promise.all([
    api.getParsedTokenAccountsByOwner(address).then(res => res.value),
    api.getParsedToken2022AccountsByOwner(address).then(res => res.value),
  ]);

  const shapes: Record<string, TokenAccountShape> = {};
  const getEpoch = epochOnce(api);

  const owner = new PublicKey(address);
  const candidates = [
    ...splTokenAccounts.map(account => ({ account, tokenProgram: PARSED_PROGRAMS.SPL_TOKEN })),
    ...token2022Accounts.map(account => ({
      account,
      tokenProgram: PARSED_PROGRAMS.SPL_TOKEN_2022,
    })),
  ];
  const entryBatches = await Promise.all(
    candidates.map(async ({ account, tokenProgram }) => {
      const assocTokenAcc = toTokenAccountWithInfo(account);
      const associatedAddress = await findAssociatedTokenAddress(
        assocTokenAcc.info.mint,
        owner,
        tokenProgram,
      );
      return associatedAddress.equals(account.pubkey) ? [{ assocTokenAcc, tokenProgram }] : [];
    }),
  );
  const flatEntries = entryBatches.flat();

  const extensionsByMint = await readMintExtensions(
    api,
    flatEntries.flatMap(({ assocTokenAcc, tokenProgram }) =>
      tokenProgram === PARSED_PROGRAMS.SPL_TOKEN_2022 ? [assocTokenAcc.info.mint.toBase58()] : [],
    ),
  );

  await Promise.all(
    flatEntries.map(async ({ assocTokenAcc, tokenProgram }) => {
      const { info } = assocTokenAcc;
      const mint = info.mint.toBase58();

      const mintExtensions =
        tokenProgram === PARSED_PROGRAMS.SPL_TOKEN_2022 ? extensionsByMint.get(mint) : undefined;

      shapes[mint] = {
        ...(info.state ? { state: info.state } : {}),
        ...(mintExtensions || info.extensions
          ? {
              extensions: await toSolanaTokenAccExtensions(
                api,
                assocTokenAcc,
                getEpoch,
                mintExtensions,
              ),
            }
          : {}),
      };
    }),
  );

  return shapes;
}

/** Solana caps `getMultipleAccounts` at 100 addresses. */
const MINT_BATCH_SIZE = 100;

async function readMintExtensions(
  api: ChainAPI,
  mints: string[],
): Promise<Map<string, MintExtensions | undefined>> {
  const byMint = new Map<string, MintExtensions | undefined>();
  const unique = [...new Set(mints)];
  if (unique.length === 0) return byMint;

  for (const batch of chunk(unique, MINT_BATCH_SIZE)) {
    const accounts = await api.getMultipleAccounts(batch);
    batch.forEach((mint, index) => {
      const account = accounts[index];
      if (!account || !("parsed" in account.data)) return;
      const parsed = tryParseAsMintAccount(account.data);
      if (!parsed || parsed instanceof Error) return;
      if (account.data.program !== PARSED_PROGRAMS.SPL_TOKEN_2022) return;
      byMint.set(mint, parsed.extensions);
    });
  }

  return byMint;
}

export async function toSolanaTokenAccExtensions(
  api: ChainAPI,
  assocTokenAcc: ParsedOnChainTokenAccountWithInfo,
  getEpoch: () => Promise<number>,
  mintExtensions?: MintExtensions,
) {
  const extensions = [...(mintExtensions || []), ...(assocTokenAcc.info.extensions || [])];
  return extensions.reduce<Promise<SolanaTokenAccountExtensions>>(async (prevPromise, tokenExt) => {
    const acc = await prevPromise;
    switch (tokenExt.extension) {
      case "interestBearingConfig": {
        const delta = await getTokenAccruedInterestDelta(
          api,
          BigNumber(assocTokenAcc.info.tokenAmount.amount),
          assocTokenAcc.info.tokenAmount.decimals,
          assocTokenAcc.info.mint.toBase58(),
          assocTokenAcc.info.owner.toBase58(),
        );
        return {
          ...acc,
          interestRate: {
            rateBps: tokenExt.state.currentRate,
            accruedDelta: delta?.toNumber(),
          },
        };
      }
      case "nonTransferable":
        return { ...acc, nonTransferable: true };
      case "permanentDelegate":
        return {
          ...acc,
          permanentDelegate: { delegateAddress: tokenExt.state?.delegate?.toBase58() },
        };
      case "memoTransfer":
        return { ...acc, requiredMemoOnTransfer: !!tokenExt.state.requireIncomingTransferMemos };
      case "transferFeeConfig": {
        const epoch = await getEpoch();
        const { newerTransferFee, olderTransferFee } = tokenExt.state;
        const transferFee = epoch >= newerTransferFee.epoch ? newerTransferFee : olderTransferFee;
        return {
          ...acc,
          transferFee: {
            feeBps: transferFee.transferFeeBasisPoints,
            maxFee: transferFee.maximumFee,
          },
        };
      }
      case "transferHook": {
        return {
          ...acc,
          transferHook: { programAddress: tokenExt.state?.programId?.toBase58() },
        };
      }
      default:
        return acc;
    }
  }, Promise.resolve({}));
}
