// Bridge adapter: connects the legacy live-common Account stack to the clean CLI models.

import { Observable, defer, firstValueFrom, lastValueFrom } from "rxjs";
import type { Subscriber } from "rxjs";
import { concatMap, map, reduce, switchMap } from "rxjs/operators";
import { createAccountDataRouter } from "@domain/api-account-data";
import type { AccountUUID } from "@domain/entity-account";
import { computeAccountUUID } from "@domain/entity-account/descriptor";
import type {} from "@domain/entity-account-receive";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { formatCurrencyUnit } from "@ledgerhq/live-common/currencies/index";
import { getAccountBridge } from "@ledgerhq/live-common/bridge/index";
import { withDevice } from "@ledgerhq/live-common/hw/deviceAccess";
import { deriveOnTransport } from "@ledgerhq/live-common/account-data/discovery/deriveOnSession";
import { legacyScanRules } from "@ledgerhq/live-common/account-data/discovery/legacyScanRules";
import {
  createFullSyncSource,
  type FullSyncHost,
} from "@ledgerhq/live-common/account-data/full-sync/createFullSyncSource";
import { placeholderAccount } from "@ledgerhq/live-common/account-data/full-sync/placeholderAccount";
import {
  discoverAccounts,
  statusThroughRouter,
  type DiscoveryHost,
} from "@features/platform-account-discovery/descriptor";
import { getPendingNativeSpent } from "@ledgerhq/live-common/bridge/generic-coin-framework/utils";
import { makeBridgeCacheSystem } from "@ledgerhq/live-common/bridge/cache";
import { descriptorToAccount } from "@ledgerhq/live-wallet/accounts";
import type {
  Account,
  AccountBridge,
  SignedOperation,
  TokenAccount,
  TransactionCommon,
} from "@ledgerhq/types-live";
import type { DeviceModelId } from "@ledgerhq/types-devices";
import type { SolanaCoinConfig } from "@ledgerhq/coin-solana/config";
import { getCurrencyConfiguration } from "@ledgerhq/live-common/config/index";
import { listSolanaStakingPositions, solanaActivationState } from "@ledgerhq/coin-solana/logic";
import { getChainAPI as getSolanaChainAPI } from "@ledgerhq/coin-solana/network/index";
import { getStakeAccountMinimumBalanceForRentExemption } from "@ledgerhq/coin-solana/network/chain/web3";
import type { SolanaAccount } from "@ledgerhq/coin-solana/types";
import { chainConfigFrom } from "@ledgerhq/coin-solana/utils";
import {
  createStakeAccountTransaction,
  delegateTransaction,
  setTransactionMemo,
  undelegateTransaction,
} from "@ledgerhq/live-common/families/solana/transactions";
import BigNumber from "bignumber.js";
import { BigNumberStrSchema, DateTimeIsoSchema } from "@shared/schema-primitives";
import type { Unit } from "@domain/entity-currency-unit";
import { toAccountDescriptorV1 } from "../../shared/accountDescriptor";
import { tokenUnit, toAccountBalances } from "../models";
import type {
  AccountBalances,
  AccountDescriptor,
  DiscoveredAccountRaw,
  HeldToken,
  Operation,
  SendEvent,
} from "../models";
import type { EarnSolanaStake, SolanaStakeLimits } from "../earn/types";
import { isStakeAmountError, SolanaStakeAmountError } from "../earn/errors";
import type { TransactionIntent } from "../intents";
import { parseAmountWithTicker } from "../intents/parse-amount";

type SendOptions = { deviceId: string; deviceModelId: DeviceModelId };

type SolanaTransactionIntent = Extract<TransactionIntent, { family: "solana" }>;

export function buildSolanaTransactionPatch(
  intent: SolanaTransactionIntent,
): Record<string, unknown> {
  switch (intent.mode) {
    case "stake.createAccount":
      return createStakeAccountTransaction(intent.validator ?? "");
    case "stake.delegate":
      return delegateTransaction(intent.stakeAccount ?? "", intent.validator ?? "");
    case "stake.undelegate":
      return undelegateTransaction(intent.stakeAccount ?? "");
    case "stake.withdraw":
      return { mode: "unstake", recipient: intent.stakeAccount ?? "" };
    case "send":
    default:
      return {
        mode: "send",
        ...(intent.memo !== undefined ? setTransactionMemo(intent.memo) : {}),
      };
  }
}

/**
 * `maxSpendable` is the generic bridge's send-max for a new stake account: spendable balance minus
 * pending debits, network fee and unstake reserve. coin-solana's validateIntent also requires the
 * stake account rent on top of an explicit amount, so the largest amount it accepts is that minus
 * the rent. Subtracting the rent here relies on `genericEstimateMaxSpendable` (#21839) leaving it in;
 * coin-solana's legacy estimateMaxSpendable took it off, but Solana no longer goes through it.
 */
export function toSolanaStakeLimits(values: {
  minimumDelegation: BigNumber;
  rent: BigNumber;
  spendableBalance: BigNumber;
  pendingDebits: BigNumber;
  maxSpendable: BigNumber;
}): SolanaStakeLimits {
  const { minimumDelegation, rent, spendableBalance, pendingDebits, maxSpendable } = values;
  const maxStakeable = BigNumber.max(maxSpendable.minus(rent), 0);
  const feeReserve = BigNumber.max(
    spendableBalance.minus(pendingDebits).minus(rent).minus(maxStakeable),
    0,
  );
  return {
    minimumDelegation: BigNumberStrSchema.parse(minimumDelegation.toFixed()),
    rent: BigNumberStrSchema.parse(rent.toFixed()),
    spendableBalance: BigNumberStrSchema.parse(spendableBalance.toFixed()),
    pendingDebits: BigNumberStrSchema.parse(pendingDebits.toFixed()),
    maxStakeable: BigNumberStrSchema.parse(maxStakeable.toFixed()),
    feeReserve: BigNumberStrSchema.parse(feeReserve.toFixed()),
  };
}

// coin-evm's prepareTransaction stores the (unbuffered) gas estimate in `tx.gasLimit`; the limit
// actually used for fees + signing is `getGasLimit(tx) = customGasLimit ?? gasLimit`. Setting
// `customGasLimit` to a buffered multiple of the estimate raises the limit without re-estimating
// (the estimate is preserved on `gasLimit`), so gas-heavy contract calls — e.g. Morpho ERC-4626
// vault deposits whose cost drifts block-to-block — don't revert out-of-gas. Only the EVM earn
// intent carries `gasLimitMultiplier`; plain sends leave it undefined and use the bare estimate.
export function applyEvmGasLimitMultiplier(tx: unknown, intent: TransactionIntent): void {
  if (intent.family !== "evm" || intent.gasLimitMultiplier === undefined) return;
  const evmTx = tx as { gasLimit?: BigNumber; customGasLimit?: BigNumber };
  const estimate = evmTx.customGasLimit ?? evmTx.gasLimit;
  if (!estimate || !BigNumber.isBigNumber(estimate)) return;
  evmTx.customGasLimit = estimate
    .multipliedBy(intent.gasLimitMultiplier)
    .integerValue(BigNumber.ROUND_CEIL);
}

export class BridgeAdapter {
  private static readonly SYNC_CONFIG: { paginationConfig: object; blacklistedTokenIds: string[] } =
    { paginationConfig: {}, blacklistedTokenIds: [] };

  private static readonly cache = (() => {
    const data: Record<string, unknown> = {};
    return makeBridgeCacheSystem({
      saveData(c, d) {
        data[c.id] = d;
        return Promise.resolve();
      },
      getData(c) {
        return Promise.resolve(data[c.id]);
      },
    });
  })();

  discoverAccounts(currencyId: string, deviceId: string): Observable<DiscoveredAccountRaw> {
    const currency = getCryptoCurrencyById(currencyId);
    return defer(() => BridgeAdapter.cache.prepareCurrency(currency)).pipe(
      switchMap(() => {
        const accounts = new Map<AccountUUID, Account>();
        const uuidByLegacyId = new Map<string, AccountUUID>();
        const fullSyncHost: FullSyncHost = {
          findAccount: accountUUID => accounts.get(accountUUID),
          prepareCurrency: c => BridgeAdapter.cache.prepareCurrency(c),
          updateAccountWithUpdater: (accountId, updater) => {
            const uuid = uuidByLegacyId.get(accountId);
            if (!uuid) return;
            const current = accounts.get(uuid);
            if (current) accounts.set(uuid, updater(current));
          },
          blacklistedTokenIds: () => BridgeAdapter.SYNC_CONFIG.blacklistedTokenIds,
        };
        const router = createAccountDataRouter([createFullSyncSource(fullSyncHost)]);
        const readStatus = statusThroughRouter(router);
        const host: DiscoveryHost = {
          derive: deriveOnTransport(job => withDevice(deviceId)(job)),
          readStatus: async (descriptor, signal) => {
            const accountUUID = computeAccountUUID(descriptor);
            if (!accounts.has(accountUUID)) {
              const placeholder = await placeholderAccount(descriptor);
              accounts.set(accountUUID, placeholder);
              uuidByLegacyId.set(placeholder.id, accountUUID);
            }
            return readStatus(descriptor, signal);
          },
        };
        return new Observable<DiscoveredAccountRaw>(subscriber => {
          const controller = new AbortController();
          const sub = discoverAccounts(host, { currencyId, ...legacyScanRules() })
            .pipe(
              map(({ descriptor }) => {
                const receive = router.read("receive", descriptor, { signal: controller.signal });
                receive.catch(() => undefined);
                return { descriptor: toAccountDescriptorV1(descriptor), receive };
              }),
              concatMap(async ({ descriptor, receive }) => {
                const { data } = await receive;
                return { descriptor, freshAddress: data.address };
              }),
            )
            .subscribe(subscriber);
          return () => {
            controller.abort();
            sub.unsubscribe();
          };
        });
      }),
    );
  }

  async getBalances(descriptor: AccountDescriptor): Promise<AccountBalances> {
    const account = await this.sync(descriptor);
    const heldTokens: HeldToken[] = [];
    for (const sub of account.subAccounts ?? []) {
      if (sub.type !== "TokenAccount") continue;
      heldTokens.push({
        token: sub.token,
        balance: BigNumberStrSchema.parse(sub.balance.toFixed()),
      });
    }
    return toAccountBalances(
      {
        kind: "native",
        assetId: account.currency.id,
        balance: BigNumberStrSchema.parse(account.balance.toFixed()),
      },
      heldTokens,
    );
  }

  async getOperations(descriptor: AccountDescriptor): Promise<Operation[]> {
    const account = await this.sync(descriptor);
    const ops: Operation[] = [];
    for (const op of account.operations) {
      ops.push(this.mapOperation(op, account.currency.id));
      // internalOperations: internal ETH transfers from contract calls — not exposed via subAccounts
      for (const internal of op.internalOperations ?? []) {
        ops.push(this.mapOperation(internal, account.currency.id, { parentId: op.id }));
      }
      // subOperations: ERC-20 transfer events within this tx — already covered by the subAccounts
      // loop below (full token history), so we skip them here to avoid duplicates.
    }
    for (const sub of account.subAccounts ?? []) {
      if (sub.type === "TokenAccount") {
        const tokenId = sub.token.id;
        const unit = tokenUnit(sub.token);
        for (const op of sub.operations) ops.push(this.mapOperation(op, tokenId, { unit }));
      }
    }
    // ISO 8601 strings from toISOString() are UTC and lexicographically ordered — string compare is safe.
    return ops.sort((a, b) => b.date.localeCompare(a.date));
  }

  async getFreshAddress(descriptor: AccountDescriptor): Promise<string> {
    const account = await this.sync(descriptor);
    return account.freshAddress;
  }

  /**
   * On-chain Solana stake accounts for the account, mapped to the serializable shape `earn
   * positions` exposes. A full bridge sync populates `stakingResources`; we surface the
   * stake-account address + delegation + activation state so `earn withdraw --stake-account` has a
   * concrete target. Returns [] for accounts without staking resources.
   */
  async getSolanaStakes(descriptor: AccountDescriptor): Promise<EarnSolanaStake[]> {
    const account = (await this.sync(descriptor)) as SolanaAccount;
    return listSolanaStakingPositions(account.stakingResources).flatMap(stake => {
      const stakeAccount = stake.positionId;
      // Without a stake account address there is nothing `earn withdraw --stake-account` could
      // target, so drop the position instead of emitting an unusable empty address.
      if (!stakeAccount) return [];
      return [
        {
          stakeAccount,
          validator: stake.validatorAddress || undefined,
          state: solanaActivationState(stake),
          stakeBalance: BigNumberStrSchema.parse(
            (stake.activeAmount ?? new BigNumber(0))
              .plus(stake.inactiveAmount ?? 0)
              .plus(stake.lockedReserve ?? 0)
              .toFixed(),
          ),
          withdrawable: BigNumberStrSchema.parse(stake.withdrawableAmount?.toFixed() ?? "0"),
        },
      ];
    });
  }

  async verifyAddress(descriptor: AccountDescriptor, deviceId: string): Promise<string> {
    const account = await this.sync(descriptor);
    const bridge = await getAccountBridge(account);
    const result = await firstValueFrom(bridge.receive(account, { deviceId, verify: true }));
    return result.address;
  }

  async prepareSend(
    descriptor: AccountDescriptor,
    intent: TransactionIntent,
  ): Promise<{ amount: string; fees: string; recipient: string }> {
    const account = await this.sync(descriptor);
    const { recipient, amount, fees } = await this.buildValidatedTx(account, intent);
    return { recipient, amount, fees };
  }

  send(
    descriptor: AccountDescriptor,
    intent: TransactionIntent,
    options: SendOptions,
  ): Observable<SendEvent> {
    return new Observable(subscriber => {
      this.executeSend(descriptor, intent, options, subscriber).catch(err => subscriber.error(err));
    });
  }

  private async executeSend(
    descriptor: AccountDescriptor,
    intent: TransactionIntent,
    { deviceId, deviceModelId }: SendOptions,
    subscriber: Subscriber<SendEvent>,
  ): Promise<void> {
    const account = await this.sync(descriptor);
    const { recipient, amount, fees, bridge, tx } = await this.buildValidatedTx(account, intent);

    subscriber.next({ type: "prepared", recipient, amount, fees });

    let signedOperation: SignedOperation | undefined;
    await new Promise<void>((resolve, reject) => {
      bridge.signOperation({ account, transaction: tx, deviceId, deviceModelId }).subscribe({
        next: event => {
          if (event.type === "device-streaming") {
            subscriber.next({
              type: "device-streaming",
              progress: event.progress,
              index: event.index,
              total: event.total,
            });
          } else if (event.type === "device-signature-requested") {
            subscriber.next({ type: "device-signature-requested" });
          } else if (event.type === "device-signature-granted") {
            subscriber.next({ type: "device-signature-granted" });
          } else if (event.type === "signed") {
            signedOperation = event.signedOperation;
          }
        },
        error: reject,
        complete: resolve,
      });
    });

    if (signedOperation === undefined)
      throw new Error("signOperation completed without a signed event");

    const op = await bridge.broadcast({ account, signedOperation });
    subscriber.next({ type: "broadcasted", txHash: op.hash });
    subscriber.complete();
  }

  private buildTxExtras(intent: TransactionIntent, tokenAccount: TokenAccount | undefined) {
    const patch: Record<string, unknown> = {};
    if (tokenAccount) patch.subAccountId = tokenAccount.id;
    switch (intent.family) {
      case "bitcoin":
        if (intent.feePerByte) patch.feePerByte = new BigNumber(intent.feePerByte);
        if (intent.rbf != null) patch.rbf = intent.rbf;
        break;
      case "evm":
        if (intent.data) {
          const hexData = intent.data.slice(2);
          if (hexData.length > 0) patch.data = Buffer.from(hexData, "hex");
        }
        break;
      case "solana":
        Object.assign(patch, buildSolanaTransactionPatch(intent));
        break;
    }
    return patch;
  }

  private async buildValidatedTx(account: Account, intent: TransactionIntent) {
    const bridge = await getAccountBridge(account);
    const nativeUnit = account.currency.units[0];
    const parsed = parseAmountWithTicker(intent.amount, account);
    const tokenAccount =
      parsed.assetId === account.currency.id
        ? undefined
        : (account.subAccounts ?? []).find(
            (s): s is TokenAccount => s.type === "TokenAccount" && s.token.id === parsed.assetId,
          );
    const amountUnit = tokenAccount ? tokenAccount.token.units[0] : nativeUnit;

    let tx = bridge.createTransaction(account);
    tx = bridge.updateTransaction(tx, {
      recipient: intent.recipient,
      amount: parsed.amount,
      ...this.buildTxExtras(intent, tokenAccount),
    });
    tx = await bridge.prepareTransaction(account, tx);
    applyEvmGasLimitMultiplier(tx, intent);
    const status = await bridge.getTransactionStatus(account, tx);
    const [firstError] = Object.entries(status.errors);
    if (firstError) {
      const [field, error] = firstError;
      if (
        field === "amount" &&
        intent.family === "solana" &&
        intent.mode === "stake.createAccount" &&
        isStakeAmountError(error)
      ) {
        // Best effort: if the lookup fails, the original error is thrown unchanged.
        const limits = await this.solanaStakeLimits(account, bridge, tx).catch(() => undefined);
        if (limits) throw new SolanaStakeAmountError(error, limits);
      }
      throw error;
    }

    return {
      // formatted summary (used by prepareSend and the "prepared" event in send)
      recipient: intent.recipient,
      amount: formatCurrencyUnit(amountUnit, status.amount, { showCode: true }),
      fees: formatCurrencyUnit(nativeUnit, status.estimatedFees, { showCode: true }),
      // raw objects needed by send to proceed to signing
      bridge,
      tx,
    };
  }

  /**
   * Uses the bridge's estimateMaxSpendable and the generic framework's pending debits so the
   * limits match what getTransactionStatus enforces.
   */
  private async solanaStakeLimits(
    account: Account,
    bridge: AccountBridge<TransactionCommon>,
    tx: TransactionCommon,
  ): Promise<SolanaStakeLimits> {
    const currencyId = account.currency.id;
    const config = getCurrencyConfiguration<SolanaCoinConfig>(currencyId);
    const api = getSolanaChainAPI(chainConfigFrom(config));
    const [minimumDelegation, rent, maxSpendable] = await Promise.all([
      api.getStakeMinimumDelegation(),
      getStakeAccountMinimumBalanceForRentExemption(api),
      bridge.estimateMaxSpendable({ account, transaction: tx }),
    ]);
    return toSolanaStakeLimits({
      minimumDelegation: new BigNumber(minimumDelegation),
      rent: new BigNumber(rent),
      spendableBalance: account.spendableBalance,
      pendingDebits: getPendingNativeSpent(account.pendingOperations ?? []),
      maxSpendable,
    });
  }

  private async sync(descriptor: AccountDescriptor): Promise<Account> {
    const account = this.buildAccount(descriptor);
    const bridge = await getAccountBridge(account);
    await BridgeAdapter.cache.prepareCurrency(account.currency);
    return lastValueFrom(
      bridge
        .sync(account, BridgeAdapter.SYNC_CONFIG)
        .pipe(reduce((acc, updater) => updater(acc), account)),
    );
  }

  private buildAccount(descriptor: AccountDescriptor): Account {
    const account = descriptorToAccount(descriptor);
    return account;
  }

  private mapOperation(
    op: Account["operations"][number],
    assetId: string,
    { parentId, unit }: { parentId?: string; unit?: Unit } = {},
  ): Operation {
    return {
      id: op.id,
      hash: op.hash,
      type: op.type,
      value: BigNumberStrSchema.parse(op.value.toFixed()),
      fee: BigNumberStrSchema.parse(op.fee.toFixed()),
      senders: op.senders,
      recipients: op.recipients,
      blockHeight: op.blockHeight ?? null,
      accountId: op.accountId,
      assetId,
      ...(unit === undefined ? {} : { unit }),
      date: DateTimeIsoSchema.parse(op.date.toISOString()),
      ...(parentId === undefined ? {} : { parentId }),
    };
  }
}
