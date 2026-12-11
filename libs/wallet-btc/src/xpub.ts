import type { BroadcastConfig } from "@ledgerhq/coin-module-framework/api/types";
import maxBy from "lodash/maxBy";
import range from "lodash/range";
import BigNumber from "bignumber.js";
import type { Logger } from "@ledgerhq/coin-module-framework/config";
import { NotEnoughBalance, RbfBuildError, RbfInsufficientFunds } from "./errors";
import { TX, Address, IStorage } from "./storage/types";
import { IExplorer } from "./explorer/types";
import { DEFAULT_EXPLORER_BATCH_SIZE } from "./explorer";
import { ICrypto } from "./crypto/types";
import { PickingStrategy } from "./pickingstrategies/types";
import {
  computeDustAmount,
  maxTxSizeCeil,
  getIncrementalFeeFloorSatVb,
  scriptToAddress,
} from "./utils";
import { TransactionInfo, InputInfo, OutputInfo } from "./types";
import { Transaction } from "bitcoinjs-lib";

type BuildTxParams = {
  destAddress: string;
  amount: BigNumber;
  feePerByte: number;
  changeAddress: Address;
  utxoPickingStrategy: PickingStrategy;
  sequence: number;
  opReturnData?: Buffer | undefined;
  originalTxId?: string;
  /** For RBF: minimum total fee (sats) so replacement pays more than original (avoids "less fees than conflicting" reject) */
  minReplacementFeeSat?: number;
  /** For RBF: fees (sats) of the unconfirmed descendants the replacement evicts with the original */
  evictedDescendantsFeeSat?: number;
  relayFeePerByteSatVb?: BigNumber;
};

type BuildTxSelection = {
  inputs: InputInfo[];
  associatedDerivations: [number, number][];
  total: BigNumber;
  fee: number;
  needChangeoutput: boolean;
};

// names inside this class and discovery logic respect BIP32 standard
class Xpub {
  storage: IStorage;

  explorer: IExplorer;

  crypto: ICrypto;

  xpub: string;

  derivationMode: string;

  freshAddress: string;

  freshAddressIndex: number;

  /** Per account (0 receive, 1 change), the addresses below this index were fetched by the last sync. */
  scannedAddressCounts: [number, number] = [0, 0];

  // https://github.com/bitcoinjs/bitcoinjs-lib/blob/27a840aac4a12338f1e40c54f3759bbd7a559944/src/bufferutils.js#L24
  // only works with number so we need to be sure to pass correct numbers
  OUTPUT_VALUE_MAX: number = Number.MAX_SAFE_INTEGER;

  GAP = 20;

  get txsSyncArraySize(): number {
    return this.explorer.batchSize ?? DEFAULT_EXPLORER_BATCH_SIZE;
  }

  // the height of the block during the previous synchronization. We do not need to repeatedly synchronize blocks lower than this height.
  // -1 means that this account has not been synchronized
  syncedBlockHeight = -1;

  // the height of the current block in blockchain
  currentBlockHeight: number | undefined = undefined;

  constructor({
    storage,
    explorer,
    crypto,
    xpub,
    derivationMode,
  }: {
    storage: IStorage;
    explorer: IExplorer;
    crypto: ICrypto;
    xpub: string;
    derivationMode: string;
  }) {
    this.storage = storage;
    this.explorer = explorer;
    this.crypto = crypto;
    this.xpub = xpub;
    this.derivationMode = derivationMode;
    this.freshAddress = "";
    this.freshAddressIndex = 0;
  }

  async syncAddress(
    logger: Logger,
    account: number,
    index: number,
    needReorg: boolean,
  ): Promise<boolean> {
    const address = await this.crypto.getAddress(this.derivationMode, this.xpub, account, index);

    this.storage.addAddress(
      `${this.crypto.network.name}-${this.derivationMode}-${this.xpub}-${account}-${index}`,
      address,
    );
    if (needReorg) {
      await this.checkAddressReorg(logger, account, index);
    }
    // in case pendings have changed we clean them out
    const hasPendings = this.storage.hasPendingTx({
      account,
      index,
    });
    if (hasPendings) {
      this.storage.removePendingTxs(logger, { account, index });
    }
    await this.fetchHydrateAndStoreNewTxs(logger, address, account, index);
    return this.storage.hasTx({
      account,
      index,
    });
  }

  async checkAddressesBlock(
    logger: Logger,
    account: number,
    index: number,
    needReorg: boolean,
    usedIndexes = new Set<number>(),
  ): Promise<boolean> {
    const results = await Promise.allSettled(
      range(this.GAP).map((_, key) => this.syncAddress(logger, account, index + key, needReorg)),
    );
    let hasTx = false;
    let loggedInvalidXpub = false;
    for (const [key, result] of results.entries()) {
      if (result.status === "fulfilled") {
        if (result.value) usedIndexes.add(index + key);
        hasTx = hasTx || !!result.value;
      } else if (result.reason instanceof Error && result.reason.name === "InvalidXpub") {
        if (!loggedInvalidXpub) {
          logger("btcwallet", "checkAddressesBlock: skipping block with undecodable xpub", {
            account,
            error: result.reason.message,
          });
          loggedInvalidXpub = true;
        }
      } else {
        throw result.reason;
      }
    }
    return hasTx;
  }

  async syncAccount(
    logger: Logger,
    account: number,
    needReorg: boolean,
    usedIndexes = new Set<number>(),
  ): Promise<number> {
    let index = 0;
    // eslint-disable-next-line no-await-in-loop
    while (await this.checkAddressesBlock(logger, account, index, needReorg, usedIndexes)) {
      index += this.GAP;
    }
    return index;
  }

  // TODO : test fail case + incremental
  async sync(logger: Logger): Promise<void> {
    const highestBlockFromStorage = this.storage.getHighestBlockHeightAndHash();
    let needReorg = !!highestBlockFromStorage;
    if (highestBlockFromStorage) {
      const highestBlockFromExplorer = await this.explorer.getBlockByHeight(
        highestBlockFromStorage.height,
      );
      if (highestBlockFromExplorer?.hash === highestBlockFromStorage.hash) {
        needReorg = false;
      }
    }
    if (needReorg) {
      this.syncedBlockHeight = -1;
    }
    const usedReceiveIndexes = new Set<number>();
    const [receiveGapStart, changeGapStart] = await Promise.all([
      this.syncAccount(logger, 0, needReorg, usedReceiveIndexes), // for receive addresses
      this.syncAccount(logger, 1, needReorg), // for change addresses
    ]);
    this.scannedAddressCounts = [receiveGapStart + this.GAP, changeGapStart + this.GAP];
    const freshAddressIndex = usedReceiveIndexes.size ? Math.max(...usedReceiveIndexes) + 1 : 0;
    const freshAddress = await this.crypto.getAddress(
      this.derivationMode,
      this.xpub,
      0,
      freshAddressIndex,
    );
    const isBehindAnotherSync = freshAddressIndex < this.freshAddressIndex;
    if (needReorg || !isBehindAnotherSync) {
      this.freshAddressIndex = freshAddressIndex;
      this.freshAddress = freshAddress;
    }
  }

  async getXpubBalance(): Promise<BigNumber> {
    const addresses = await this.getXpubAddresses();
    return this.getAddressesBalance(addresses);
  }

  async getAccountBalance(account: number): Promise<BigNumber> {
    const addresses = await this.getAccountAddresses(account);
    return this.getAddressesBalance(addresses);
  }

  async getAddressBalance(address: Address): Promise<BigNumber> {
    const unspentUtxos = this.storage.getAddressUnspentUtxos(address);
    return unspentUtxos.reduce((total, { value }) => total.plus(value), new BigNumber(0));
  }

  async getXpubAddresses(): Promise<Address[]> {
    return this.storage.getUniquesAddresses({});
  }

  async getAccountAddresses(account: number): Promise<Address[]> {
    return this.storage.getUniquesAddresses({ account });
  }

  async getNewAddress(account: number, gap: number): Promise<Address> {
    const accountAddresses = await this.getAccountAddresses(account);
    const lastIndex = (maxBy(accountAddresses, "index") || { index: -1 }).index;
    let index: number;
    if (lastIndex === -1) {
      index = 0;
    } else {
      index = lastIndex + gap;
    }
    const address: Address = {
      address: await this.crypto.getAddress(this.derivationMode, this.xpub, account, index),
      account,
      index,
    };

    return address;
  }

  async buildTx(logger: Logger, params: BuildTxParams): Promise<TransactionInfo> {
    const {
      amount,
      opReturnData,
      destAddress,
      changeAddress,
      utxoPickingStrategy,
      feePerByte,
      sequence,
      originalTxId,
      minReplacementFeeSat,
      evictedDescendantsFeeSat,
      relayFeePerByteSatVb,
    } = params;

    const outputs = this.buildOutputs({ amount, opReturnData, destAddress });

    let txSelection: BuildTxSelection;
    let originalTxObj: Transaction | null = null;
    if (originalTxId) {
      try {
        const rbfSelection = await this.buildRbfSelection({
          originalTxId,
          outputs,
          feePerByte,
          ...(minReplacementFeeSat === undefined ? {} : { minReplacementFeeSat }),
        });
        txSelection = rbfSelection;
        originalTxObj = rbfSelection.originalTxObj;
      } catch (error) {
        throw new RbfBuildError(
          "Failed to build RBF transaction: " + (error instanceof Error ? error.message : error),
          { cause: error },
        );
      }
    } else {
      txSelection = await this.buildRegularSelection(logger, {
        outputs,
        utxoPickingStrategy,
        feePerByte,
        amount,
        sequence,
      });
    }

    const { inputs, associatedDerivations, total, fee, needChangeoutput } = txSelection;

    const txSize = maxTxSizeCeil(
      inputs.length,
      outputs.map(o => o.script),
      true,
      this.crypto,
      this.derivationMode,
    );

    const dustLimit = computeDustAmount(this.crypto, txSize, {
      derivationMode: this.derivationMode,
      relayFeePerByteSatVb,
    });

    // Abandon the change output if change output amount is less than dust amount
    if (needChangeoutput && total.minus(amount).minus(fee).gt(dustLimit)) {
      outputs.push({
        script: this.crypto.toOutputScript(changeAddress.address),
        value: total.minus(amount).minus(fee),
        address: changeAddress.address,
        isChange: true,
      });
    }

    const outputsValue: BigNumber = outputs.reduce((cur, o) => cur.plus(o.value), new BigNumber(0));
    // For RBF transactions, validate that the absolute fee increase meets the minimum requirements
    if (originalTxId && originalTxObj) {
      try {
        await this.enforceRbfAbsoluteFeeIncrease({
          originalTxObj,
          total,
          outputs,
          outputsValue,
          dustLimit,
          replacementVsizeEstimate: maxTxSizeCeil(
            inputs.length,
            outputs.map(o => o.script),
            true,
            this.crypto,
            this.derivationMode,
          ),
          fallbackReducibleAddress: changeAddress.address,
          ...(minReplacementFeeSat === undefined ? {} : { minReplacementFeeSat }),
          ...(evictedDescendantsFeeSat === undefined ? {} : { evictedDescendantsFeeSat }),
        });
      } catch (error) {
        throw new RbfBuildError(
          "Failed to build RBF transaction: " + (error instanceof Error ? error.message : error),
          { cause: error },
        );
      }
    }
    const result = {
      inputs,
      associatedDerivations,
      outputs,
      fee: total.minus(outputs.reduce((cur, o) => cur.plus(o.value), new BigNumber(0))).toNumber(),
      changeAddress: changeAddress,
    };
    return result;
  }

  private buildOutputs({
    amount,
    opReturnData,
    destAddress,
  }: Pick<BuildTxParams, "amount" | "opReturnData" | "destAddress">): OutputInfo[] {
    const outputs: OutputInfo[] = [];

    if (opReturnData) {
      outputs.push({
        script: this.crypto.toOpReturnOutputScript(opReturnData),
        value: new BigNumber(0),
        address: null,
        isChange: false,
      });
    }

    // outputs splitting
    // btc only support value fitting in uint64 and the lib
    // we use to serialize output only take js number in params
    // that are actually even more restricted
    const desiredOutputLeftToFit: OutputInfo = {
      script: this.crypto.toOutputScript(destAddress),
      value: amount,
      address: destAddress,
      isChange: false,
    };

    while (desiredOutputLeftToFit.value.gt(this.OUTPUT_VALUE_MAX)) {
      outputs.push({
        script: desiredOutputLeftToFit.script,
        value: new BigNumber(this.OUTPUT_VALUE_MAX),
        address: destAddress,
        isChange: false,
      });

      desiredOutputLeftToFit.value = desiredOutputLeftToFit.value.minus(this.OUTPUT_VALUE_MAX);
    }

    if (desiredOutputLeftToFit.value.gt(0)) {
      outputs.push(desiredOutputLeftToFit);
    }

    return outputs;
  }

  private async buildRbfSelection({
    originalTxId,
    outputs,
    feePerByte,
    minReplacementFeeSat,
  }: Pick<BuildTxParams, "originalTxId" | "feePerByte" | "minReplacementFeeSat"> & {
    outputs: OutputInfo[];
  }): Promise<BuildTxSelection & { originalTxObj: Transaction }> {
    const originalTx = await this.explorer.getTxHex(originalTxId!);
    const originalTxObj = Transaction.fromHex(originalTx);

    // Build inputs and their associated derivations from the original transaction
    const inputsWithDerivations = await Promise.all(
      originalTxObj.ins.map(async input => {
        const prevTxId = Buffer.from(Uint8Array.from(input.hash)).reverse().toString("hex");

        const prevTxHex = await this.explorer.getTxHex(prevTxId);
        const prevTx = Transaction.fromHex(prevTxHex);

        const prevOut = prevTx.outs[input.index];
        if (!prevOut) {
          throw new Error("Previous output not found");
        }

        const address = scriptToAddress(Buffer.from(prevOut.script), this.crypto);

        // Look up the derivation path for this address from storage
        const storedTx = this.storage.getTx(address, prevTxId);
        const derivation: [number, number] = storedTx
          ? [storedTx.account || 0, storedTx.index || 0]
          : [0, 0]; // Fallback if not found

        const reconstructedInput: InputInfo = {
          txHex: prevTxHex,
          value: prevOut.value.toString(),
          address,
          output_hash: prevTxId,
          output_index: input.index,
          sequence: input.sequence,
          block_height: null,
        };
        return {
          input: reconstructedInput,
          derivation,
        };
      }),
    );

    const inputs = inputsWithDerivations.map(item => item.input);
    const associatedDerivations = inputsWithDerivations.map(item => item.derivation);
    const total = inputs.reduce((sum, inp) => sum.plus(new BigNumber(inp.value)), new BigNumber(0));

    // For RBF, fee must be at least (estimatedSize * feePerByte) AND at least minReplacementFeeSat
    // so that total fee is strictly greater than the original (replacement can be smaller vsize)
    const estimatedTxSize = maxTxSizeCeil(
      inputs.length,
      outputs.map(o => o.script),
      true,
      this.crypto,
      this.derivationMode,
    );
    const feeFromRate = estimatedTxSize * feePerByte;
    const fee =
      typeof minReplacementFeeSat === "number"
        ? Math.max(feeFromRate, minReplacementFeeSat)
        : feeFromRate;

    return {
      inputs,
      associatedDerivations,
      total,
      fee,
      needChangeoutput: true,
      originalTxObj,
    };
  }

  private async buildRegularSelection(
    logger: Logger,
    {
      outputs,
      utxoPickingStrategy,
      feePerByte,
      amount,
      sequence,
    }: Pick<BuildTxParams, "utxoPickingStrategy" | "feePerByte" | "amount" | "sequence"> & {
      outputs: OutputInfo[];
    },
  ): Promise<BuildTxSelection> {
    const txHexMap = await this.prefetchTxHexAndExcludeUnavailableUtxos(utxoPickingStrategy);
    const result = await utxoPickingStrategy.selectUnspentUtxosToUse(
      logger,
      this,
      outputs,
      feePerByte,
    );
    const unspentUtxoSelected = result.unspentUtxos;
    const fee = result.fee;
    const needChangeoutput = result.needChangeoutput;

    const total = unspentUtxoSelected.reduce(
      (sum, utxo) => sum.plus(new BigNumber(utxo.value)),
      new BigNumber(0),
    );
    if (total.lt(amount.plus(fee))) {
      throw new NotEnoughBalance();
    }

    const txs = await Promise.all(
      unspentUtxoSelected.map(unspentUtxo =>
        this.storage.getTx(unspentUtxo.address, unspentUtxo.output_hash),
      ),
    );

    const successfulSelections = unspentUtxoSelected.map(utxo => ({
      unspentUtxo: utxo,
      txHex: txHexMap.get(utxo.output_hash)!,
    }));

    const inputs = successfulSelections.map(({ unspentUtxo, txHex }) => ({
      txHex,
      value: unspentUtxo.value,
      address: unspentUtxo.address,
      output_hash: unspentUtxo.output_hash,
      output_index: unspentUtxo.output_index,
      sequence,
      block_height: unspentUtxo.block_height || null,
    }));

    const associatedDerivations = unspentUtxoSelected.map((_utxo, index) => {
      if (!txs[index]) {
        throw new Error("Invalid index in txs[index]");
      }
      const derivation: [number, number] = [txs[index]?.account || 0, txs[index]?.index || 0];
      return derivation;
    });

    return {
      inputs,
      associatedDerivations,
      total,
      fee,
      needChangeoutput,
    };
  }

  private async prefetchTxHexAndExcludeUnavailableUtxos(
    utxoPickingStrategy: PickingStrategy,
  ): Promise<Map<string, string>> {
    // Pre-fetch txHex for all unspent UTXOs upfront (deduplicated by hash)
    // so the picking strategy only sees UTXOs we can actually use.
    const addresses = await this.getXpubAddresses();
    const allUnspentUtxos = addresses.flatMap(
      address => this.storage.getAddressUnspentUtxos(address) || [],
    );

    const uniqueHashes = [...new Set(allUnspentUtxos.map(u => u.output_hash))];
    const txHexResults = await Promise.allSettled(
      uniqueHashes.map(hash => this.explorer.getTxHex(hash)),
    );

    const txHexMap = new Map<string, string>();
    uniqueHashes.forEach((hash, idx) => {
      const result = txHexResults[idx];
      if (result.status === "fulfilled") {
        txHexMap.set(hash, result.value);
      }
    });

    // Exclude UTXOs whose txHex couldn't be fetched (e.g. replaced pending txs)
    allUnspentUtxos.forEach(utxo => {
      if (!txHexMap.has(utxo.output_hash)) {
        const alreadyExcluded = utxoPickingStrategy.excludedUTXOs.some(
          excluded =>
            excluded.hash === utxo.output_hash && excluded.outputIndex === utxo.output_index,
        );
        if (!alreadyExcluded) {
          utxoPickingStrategy.excludedUTXOs.push({
            hash: utxo.output_hash,
            outputIndex: utxo.output_index,
          });
        }
      }
    });
    return txHexMap;
  }

  private async enforceRbfAbsoluteFeeIncrease({
    originalTxObj,
    total,
    outputs,
    outputsValue,
    dustLimit,
    replacementVsizeEstimate,
    fallbackReducibleAddress,
    minReplacementFeeSat,
    evictedDescendantsFeeSat,
  }: {
    originalTxObj: Transaction;
    total: BigNumber;
    outputs: OutputInfo[];
    outputsValue: BigNumber;
    dustLimit: number;
    replacementVsizeEstimate?: number;
    fallbackReducibleAddress?: string;
    minReplacementFeeSat?: number;
    evictedDescendantsFeeSat?: number;
  }): Promise<void> {
    // Calculate original transaction's fee
    const originalInputValues = await Promise.all(
      originalTxObj.ins.map(async input => {
        const txid = Buffer.from(Uint8Array.from(input.hash)).reverse().toString("hex");
        const prevTxHex = await this.explorer.getTxHex(txid);
        const prevTx = Transaction.fromHex(prevTxHex);
        return Number(prevTx.outs[input.index].value);
      }),
    );
    const originalTotalInput = originalInputValues.reduce((a, b) => a + b, 0);
    const originalTotalOutput = originalTxObj.outs.reduce((a, o) => a + Number(o.value), 0);
    const originalFee = originalTotalInput - originalTotalOutput;

    const incrementalFeeRateSatVb = await getIncrementalFeeFloorSatVb(this.explorer);
    const originalVsize = originalTxObj.virtualSize();
    const requiredDeltaVsize = Math.max(originalVsize, replacementVsizeEstimate ?? 0);
    const minAbsoluteFeeIncrease = incrementalFeeRateSatVb
      .times(requiredDeltaVsize)
      .integerValue(BigNumber.ROUND_CEIL)
      .toNumber();

    // BIP125 rule 3 and 4: every evicted fee, plus relay fee for the replacement's size.
    const evictedFee = originalFee + (evictedDescendantsFeeSat ?? 0);
    const requiredFee = Math.max(evictedFee + minAbsoluteFeeIncrease, minReplacementFeeSat ?? 0);
    const actualFee = total.minus(outputsValue).toNumber();
    if (actualFee >= requiredFee) {
      return;
    }

    // We need to increase the fee by reducing a wallet-controlled output.
    // Prefer explicit change output, but for cancel/send-max-like replacements
    // the wallet-controlled output can be the main recipient output to self.
    const additionalFeeNeeded = requiredFee - actualFee;
    const changeOutput = outputs.find(o => o.isChange);
    const fallbackReducibleOutput =
      !changeOutput && fallbackReducibleAddress
        ? outputs.find(o => !o.isChange && o.address === fallbackReducibleAddress)
        : undefined;
    const reducibleOutput = changeOutput ?? fallbackReducibleOutput;
    if (!reducibleOutput) {
      throw new RbfInsufficientFunds(
        `RBF requires an additional ${additionalFeeNeeded} sats fee increase but there is no change output to reduce (e.g. send-max). Cannot build a valid replacement.`,
      );
    }

    const newChangeValue = reducibleOutput.value.minus(additionalFeeNeeded);
    if (newChangeValue.lt(dustLimit)) {
      // Dropping the output must still cover the fee and leave at least one output.
      if (newChangeValue.lt(0) || outputs.length === 1) {
        throw new RbfInsufficientFunds(
          `RBF requires an additional ${additionalFeeNeeded} sats fee increase, more than the ${reducibleOutput.value.toFixed()} sats output it can be taken from can pay. Cannot build a valid replacement.`,
        );
      }
      const changeIndex = outputs.indexOf(reducibleOutput);
      outputs.splice(changeIndex, 1);
    } else {
      reducibleOutput.value = newChangeValue;
    }
  }

  async broadcastTx(
    rawTxHex: string,
    broadcastConfig?: Pick<BroadcastConfig, "source">,
  ): Promise<{ data: { result: string } }> {
    return this.explorer.broadcast(rawTxHex, broadcastConfig);
  }

  // internal
  async getAddressesBalance(addresses: Address[]): Promise<BigNumber> {
    const balances = await Promise.all(addresses.map(address => this.getAddressBalance(address)));

    return balances.reduce((total, balance) => total.plus(balance), new BigNumber(0));
  }

  async fetchHydrateAndStoreNewTxs(
    logger: Logger,
    address: string,
    account: number,
    index: number,
  ): Promise<number> {
    let pendingTxs: TX[] = [];
    let txs: TX[] = [];
    let inserted = 0;
    let lastTxBlockheight =
      this.storage.getLastConfirmedTxBlock({
        account,
        index,
      })?.height || -1;
    lastTxBlockheight = Math.max(lastTxBlockheight, this.syncedBlockHeight);
    let token: string | null = null;
    do {
      if (token) {
        // if there is a token it means it's not the first page, we need to fetch only non-pending txs. There is no pagination for pending txs
        const result = await this.explorer.getTxsSinceBlockheight(
          this.txsSyncArraySize,
          { address, account, index },
          lastTxBlockheight + 1,
          this.currentBlockHeight,
          false,
          token,
        );
        txs = result.txs;
        token = result.nextPageToken;
        inserted += this.storage.appendTxs(logger, txs); // insert not pending tx
      } else {
        // if there is no token it means it's the first page, we need to fetch pending txs and non-pending txs
        const [pendingResult, txsResult]: [
          { txs: TX[]; nextPageToken: string | null },
          { txs: TX[]; nextPageToken: string | null },
        ] = await Promise.all([
          this.explorer.getTxsSinceBlockheight(
            this.txsSyncArraySize,
            { address, account, index },
            0,
            this.currentBlockHeight,
            true,
            token,
          ),
          this.explorer.getTxsSinceBlockheight(
            this.txsSyncArraySize,
            { address, account, index },
            lastTxBlockheight + 1,
            this.currentBlockHeight,
            false,
            token,
          ),
        ]);
        pendingTxs = pendingResult.txs;
        txs = txsResult.txs;
        token = txsResult.nextPageToken;
        inserted += this.storage.appendTxs(logger, txs); // insert not pending tx
      }
    } while (token); // loop until no more txs, if there is a token it means there is more txs to fetch
    inserted += this.storage.appendTxs(logger, pendingTxs); // insert pending tx
    return inserted;
  }

  async checkAddressReorg(logger: Logger, account: number, index: number): Promise<void> {
    const lastConfirmedTxBlock = this.storage.getLastConfirmedTxBlock({
      account,
      index,
    });

    if (!lastConfirmedTxBlock) {
      return;
    }

    const block = await this.explorer.getBlockByHeight(lastConfirmedTxBlock.height);

    // all good the block is valid
    if (block && block.hash === lastConfirmedTxBlock.hash) {
      return;
    }

    // in this case the block is not valid so we delete everything
    // for that address
    // TODO: delete only everything for this (address, block)
    // but need to think if its possible with current storage implem

    this.storage.removeTxs(logger, {
      account,
      index,
    });
  }
}

export default Xpub;
