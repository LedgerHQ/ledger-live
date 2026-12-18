import { AccountDataNotServedError, type AccountTarget } from "@domain/api-account-data";
import {
  SignatureMismatchError,
  TransactionNotSignableError,
  type AccountSendCapability,
  type TransactionSignEvent,
} from "@domain/api-account-transaction";
import type { AccountDescriptor } from "@domain/entity-account-descriptor";
import {
  BroadcastedTransactionSchema,
  FeeEstimateSchema,
  PreparedTransactionSchema,
  type BroadcastedTransaction,
  type FeeEstimate,
  type PreparedTransaction,
  type SendRequest,
  type TransactionIssue,
} from "@domain/entity-account-transaction";
import { currencyIdFromNetwork } from "@domain/entity-network";
import type { AccountLock } from "@features/platform-coin-modules";
import type { AccountIntent } from "@ledgerhq/account-module-framework";
import type {
  FeeEstimation,
  FeesStrategy,
  StringMemo,
} from "@ledgerhq/coin-module-framework/api/types";
import { Observable } from "rxjs";
import type { AccountModuleHost } from "./accountModuleHost";
import { craftedOf, signedOf, toPreparedPayload, type SignedPayload } from "./internals/payload";
import type { Refreshing } from "./internals/refresh";
import { toAccountOperationsPage } from "./internals/toAccountModuleOperations";

const PRESETS: ReadonlySet<string> = new Set<FeesStrategy>(["slow", "medium", "fast"]);
const isPreset = (strategy: string | undefined): strategy is FeesStrategy =>
  strategy !== undefined && PRESETS.has(strategy);

const FIELDS = new Set<TransactionIssue["field"]>(["recipient", "amount", "fees", "memo"]);
const OWN_ERROR_KEYS = new Set(["name", "message", "stack", "cause"]);

function paramsOf(error: Error): TransactionIssue["params"] {
  const entries = Object.entries(error).filter(
    (entry): entry is [string, string | number] =>
      !OWN_ERROR_KEYS.has(entry[0]) &&
      (typeof entry[1] === "string" || typeof entry[1] === "number"),
  );
  return entries.length > 0 ? Object.fromEntries(entries) : undefined;
}

const issuesOf = (errors: Record<string, Error>): TransactionIssue[] =>
  Object.entries(errors).map(([key, error]) => {
    const field = FIELDS.has(key as TransactionIssue["field"])
      ? (key as TransactionIssue["field"])
      : undefined;
    const params = paramsOf(error);
    return {
      name: error.name,
      message: error.message,
      ...(field ? { field } : {}),
      ...(params ? { params } : {}),
    };
  });

function customFeesOf(request: SendRequest): FeeEstimation | undefined {
  if (request.feeStrategy !== "custom" || !request.customFees) return undefined;
  const { fees, ...parameters } = request.customFees;
  return {
    value: BigInt(fees ?? "0"),
    parameters: Object.fromEntries(
      Object.entries(parameters).map(([key, value]) => [key, BigInt(value)]),
    ),
  };
}

const toStringMemo = ({ value, type }: NonNullable<SendRequest["memo"]>): StringMemo<string> => ({
  type: "string",
  kind: type ?? "text",
  value,
});

function toAccountIntent(
  currencyId: string,
  request: SendRequest,
  feeStrategy = request.feeStrategy,
): AccountIntent {
  if (request.assetId !== currencyId) {
    throw new AccountDataNotServedError(`Sending ${request.assetId} is left to the next source`);
  }
  if (request.feeAssetId !== undefined && request.feeAssetId !== currencyId) {
    throw new AccountDataNotServedError("Fees in another asset are left to the next source");
  }
  return {
    intentType: "transaction",
    type: "send",
    recipient: request.recipient,
    amount: BigInt(request.amount),
    asset: { type: "native" },
    ...(isPreset(feeStrategy) ? { feesStrategy: feeStrategy } : {}),
    ...(request.useAllAmount ? { useAllAmount: true } : {}),
    ...(request.memo ? { memo: toStringMemo(request.memo) } : {}),
    ...(request.familyOptions ? { accountOptions: request.familyOptions } : {}),
  };
}

/**
 * `AccountSendCapability` backed by `AccountModuleApi`. A send the account module cannot serve, a
 * token, fees in another asset or an account without a signer, is handed to the next source.
 */
export function createCoinModuleSendCapability(
  host: AccountModuleHost,
  {
    routes,
    lock,
    refreshing,
  }: {
    routes: (descriptor: AccountDescriptor) => boolean;
    lock: AccountLock;
    refreshing: Refreshing;
  },
): AccountSendCapability {
  const broadcastAttempted = new Set<string>();

  const accountOf = async ({ accountUUID, descriptor }: AccountTarget) => {
    const currencyId = currencyIdFromNetwork(descriptor.network);
    const binding = await host.getAccountModule(currencyId);
    if (!binding?.signTransaction) {
      throw new AccountDataNotServedError(`No account module signs for ${currencyId}`);
    }
    const account = await binding.accountDataOf(accountUUID, descriptor);
    return { currencyId, binding, account, signTransaction: binding.signTransaction };
  };

  return {
    supports: routes,

    estimateFees: async (target, request, strategies): Promise<FeeEstimate[]> => {
      const { currencyId, binding, account } = await accountOf(target);
      return Promise.all(
        strategies.map(async strategy => {
          const estimation = await binding.module.estimateFees(
            binding.context,
            account,
            toAccountIntent(currencyId, request, strategy),
          );
          return FeeEstimateSchema.parse({
            strategy,
            fees: estimation.value.toString(),
            feeAssetId: currencyId,
          });
        }),
      );
    },

    prepare: async (target, request): Promise<PreparedTransaction> => {
      const { currencyId, binding, account } = await accountOf(target);
      const intent = toAccountIntent(currencyId, request);
      const customFees = customFeesOf(request);
      const options = customFees ? { customFees } : undefined;
      return lock.run(target.accountUUID, async () => {
        await refreshing(undefined, signal =>
          binding.module.readBatch(
            binding.context,
            account,
            {
              balances: true,
              pendingOperations: true,
              ...(binding.module.getHoldings ? { utxos: true } : {}),
            },
            { refresh: true, signal },
          ),
        );
        const validation = await binding.module.validateIntent(
          binding.context,
          account,
          intent,
          options,
        );
        const errors = issuesOf(validation.errors);
        const crafted =
          errors.length === 0
            ? await binding.module.craftTransaction(binding.context, account, intent, options)
            : undefined;
        return PreparedTransactionSchema.parse({
          request,
          amount: validation.amount.toString(),
          fees: validation.estimatedFees.toString(),
          feeAssetId: currencyId,
          totalSpent: validation.totalSpent.toString(),
          errors,
          warnings: issuesOf(validation.warnings),
          payload: crafted ? toPreparedPayload(crafted) : null,
        });
      });
    },

    sign: (target, prepared, device) =>
      new Observable<TransactionSignEvent>(subscriber => {
        const run = async () => {
          if (prepared.errors.length > 0 || prepared.payload === null) {
            throw new TransactionNotSignableError(prepared.errors[0]?.name ?? "Nothing crafted");
          }
          const crafted = craftedOf(prepared.payload);
          const { binding, account, signTransaction } = await accountOf(target);
          subscriber.next({ type: "device-signature-requested" });
          const { signatures, pubkey } = await signTransaction(device, account, crafted);
          subscriber.next({ type: "device-signature-granted" });
          const signed = await lock.run(target.accountUUID, () =>
            binding.module.combine(
              binding.context,
              account,
              crafted,
              signatures,
              pubkey ? { pubkey } : undefined,
            ),
          );
          const payload: SignedPayload = { unsigned: crafted.transaction, signed };
          subscriber.next({ type: "signed", signed: { payload } });
          subscriber.complete();
        };
        run().catch((error: unknown) => subscriber.error(error));
      }),

    broadcast: async (target, prepared, signedTransaction): Promise<BroadcastedTransaction> => {
      const crafted = craftedOf(prepared.payload);
      const { unsigned, signed } = signedOf(signedTransaction.payload);
      if (unsigned !== crafted.transaction) {
        throw new SignatureMismatchError("This signature is not of this preparation");
      }
      broadcastAttempted.add(crafted.transaction);
      const { currencyId, binding, account } = await accountOf(target);
      const operation = await lock.run(target.accountUUID, () =>
        binding.module.broadcast(binding.context, account, signed, crafted),
      );
      const { operations } = await toAccountOperationsPage(
        currencyId,
        { items: [operation] },
        binding.resolveTokenId,
        new Set(host.blacklistedTokenIds?.()),
      ).catch(() => ({ operations: [] }));
      return BroadcastedTransactionSchema.parse({ hash: operation.hash, operations });
    },

    release: (target, prepared) => {
      if (prepared.payload === null) return;
      const crafted = craftedOf(prepared.payload);
      if (broadcastAttempted.has(crafted.transaction)) return;
      void accountOf(target)
        .then(({ binding, account }) => {
          const { releaseReservation } = binding;
          if (!releaseReservation) return undefined;
          return lock.run(target.accountUUID, async () => {
            if (broadcastAttempted.has(crafted.transaction)) return;
            await releaseReservation(account, crafted);
          });
        })
        .catch(() => undefined);
    },
  };
}
