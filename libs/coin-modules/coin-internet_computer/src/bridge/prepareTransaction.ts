import { AccountBridge } from "@ledgerhq/types-live";
import BigNumber from "bignumber.js";
import type { IcpContext } from "../config";
import { getRandomTransferID } from "../common-logic/utils";
import {
  getNeuronStakeSubAccountIdentifier,
  recoverStakeMemo,
} from "../logic/buildNeuronTransaction";
import { derivePrincipalFromPubkey } from "../logic/crypto";
import { validateAddress } from "../logic/validation";
import { getTransferFee } from "../tuning";
import { ICPAccount, InternetComputerOperation, TRANSFER_TYPES, Transaction } from "../types";
import { getAddress } from "./bridgeHelpers/addresses";

/**
 * The account bridge's `prepareTransaction`. It sets the fee of a transfer to the config's transfer
 * fee, which `signOperation` signs; a governance call carries none.
 */
export const buildPrepareTransaction =
  (context: IcpContext): AccountBridge<Transaction>["prepareTransaction"] =>
  async (account, transaction) => {
    const { address } = getAddress(account);
    const fees = TRANSFER_TYPES.has(transaction.type)
      ? new BigNumber(getTransferFee(await context.config()).toString())
      : new BigNumber(0);
    let tx = fees.eq(transaction.fees) ? transaction : { ...transaction, fees };

    if (tx.type === "create_neuron" && !tx.recipient && account.xpub) {
      // Derive the fresh neuron's governance subaccount and stake to it. The nonce is both the
      // transfer memo (so this creating transfer is later recoverable) and the claim nonce.
      const controller = derivePrincipalFromPubkey(account.xpub);
      const nonce = getRandomTransferID();
      tx = {
        ...tx,
        recipient: getNeuronStakeSubAccountIdentifier(controller, BigInt(nonce)),
        memo: nonce,
        stakeNonce: nonce,
      };
    } else if (tx.type === "increase_stake" && account.xpub) {
      // Top up an existing neuron: transfer (memo 0, so sync classifies it TOP_UP_NEURON) and recover
      // the stake nonce from history so broadcast can refresh it permissionlessly (no second
      // signature). stakeNonce stays unset when unrecoverable, and getTransactionStatus rejects it.
      const neuron = (account as ICPAccount).neurons?.fullNeurons.find(
        n => n.id?.toString() === tx.neuronId,
      );
      if (neuron) {
        const controller = derivePrincipalFromPubkey(account.xpub);
        const stakeNonce = recoverStakeMemo(
          account.operations as InternetComputerOperation[],
          neuron,
          controller,
        );
        // Force memo 0 (cleared) so a stale non-zero memo carried in from another flow can't push the
        // top-up transfer to STAKE_NEURON at sync time.
        tx = {
          ...tx,
          recipient: neuron.accountIdentifier,
          memo: undefined,
          ...(stakeNonce && { stakeNonce }),
        };
      }
    }

    if (
      tx.useAllAmount &&
      tx.recipient &&
      validateAddress(tx.recipient).isValid &&
      validateAddress(address).isValid
    ) {
      return { ...tx, amount: account.spendableBalance.minus(fees) };
    }

    return tx;
  };
