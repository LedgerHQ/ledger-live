import type { Account } from "@ledgerhq/types-live";
import type { Transaction as BtcTransaction } from "@ledgerhq/coin-bitcoin/types";
import { buildTransaction } from "@ledgerhq/coin-bitcoin/buildTransaction";
import { getBoundWalletAccount } from "../coinConfig";
import { buildRbfCancelTx, buildRbfSpeedUpTx } from "./buildRbfTransaction";

type Args = { mainAccount: Account; transactionToUpdate: BtcTransaction };
type BuildReplacement = (account: Account, originalTxId: string) => Promise<BtcTransaction>;

const CHECK_TTL_MS = 60_000;
const UNSETTLED_CHECK_TTL_MS = 10_000;
const CANNOT_BUILD_ERRORS = new Set(["RbfInsufficientFunds", "NotEnoughBalance", "DustLimit"]);
type Check = { expiresAt: number; canBuild: Promise<boolean> };
const checks = new Map<string, Check>();

const cannotBuild = (error: unknown): boolean =>
  error instanceof Error &&
  (CANNOT_BUILD_ERRORS.has(error.name) ||
    (error.name === "RbfBuildError" && cannotBuild(error.cause)));

type Outcome = { canBuild: boolean; settled: boolean };

/** A replacement spends only the original's inputs, so it is offered only if it builds. */
const checkReplacement = async (
  mainAccount: Account,
  originalTxId: string,
  buildReplacement: BuildReplacement,
): Promise<Outcome> => {
  const { config } = getBoundWalletAccount(mainAccount);
  const replacement = await buildReplacement(mainAccount, originalTxId);
  try {
    await buildTransaction(config, () => {}, mainAccount, replacement);
    return { canBuild: true, settled: true };
  } catch (error) {
    // Other build errors, such as explorer failures, show again when the user picks the option.
    return { canBuild: !cannotBuild(error), settled: false };
  }
};

const dropExpiredChecks = (now: number) => {
  checks.forEach((check, key) => {
    if (check.expiresAt <= now) checks.delete(key);
  });
};

/** One build per account, original and kind: kept a minute if it built, a few seconds otherwise. */
const canBuildReplacement = (
  kind: string,
  { mainAccount, transactionToUpdate }: Args,
  buildReplacement: BuildReplacement,
): Promise<boolean> => {
  const originalTxId = transactionToUpdate.replaceTxId;
  if (!originalTxId) return Promise.resolve(true);

  const key = `${kind}|${mainAccount.id}|${originalTxId}`;
  const now = Date.now();
  dropExpiredChecks(now);
  const cached = checks.get(key);
  if (cached) return cached.canBuild;

  const check: Check = {
    expiresAt: now + CHECK_TTL_MS,
    canBuild: checkReplacement(mainAccount, originalTxId, buildReplacement)
      .catch((): Outcome => ({ canBuild: false, settled: false }))
      .then(({ canBuild, settled }) => {
        if (!settled) {
          check.expiresAt = Math.min(check.expiresAt, Date.now() + UNSETTLED_CHECK_TTL_MS);
        }
        return canBuild;
      }),
  };
  checks.set(key, check);
  return check.canBuild;
};

export const hasMinimumFundsToCancel = (args: Args): Promise<boolean> =>
  canBuildReplacement("cancel", args, buildRbfCancelTx);

export const hasMinimumFundsToSpeedUp = (args: Args): Promise<boolean> =>
  canBuildReplacement("speed-up", args, buildRbfSpeedUpTx);
