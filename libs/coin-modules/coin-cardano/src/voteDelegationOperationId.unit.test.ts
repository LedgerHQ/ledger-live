import {
  types as TyphonTypes,
  Transaction as TyphonTransaction,
  address as TyphonAddress,
} from "@stricahq/typhonjs";
import BigNumber from "bignumber.js";
import type { APITransaction } from "./api/api-types";
import { buildOptimisticOperation } from "./buildOptimisticOperation";
import { getCardanoAccountFixture } from "./fixtures/accounts";
import { getProtocolParamsFixture } from "./fixtures/protocolParams";
import { getAccountStakeCredential } from "./logic";
import { mapTxToAccountOperation } from "./synchronisation";
import { Transaction } from "./types";

describe("vote delegation operation id", () => {
  it("is the same for the optimistic operation and the confirmed one", () => {
    const account = getCardanoAccountFixture({ delegation: undefined });
    account.cardanoResources.protocolParams = getProtocolParamsFixture();
    const paymentKey = account.cardanoResources.externalCredentials[0].key;
    const stake = getAccountStakeCredential(account.xpub ?? "", account.index);
    const ownAddress = new TyphonAddress.EnterpriseAddress(TyphonTypes.NetworkId.TESTNET, {
      hash: Buffer.from(paymentKey, "hex"),
      type: TyphonTypes.HashType.ADDRESS,
    });

    const unsignedTx = {
      getInputs: () => [{ address: ownAddress, amount: new BigNumber(3e6) }],
      getOutputs: () => [{ address: ownAddress, amount: new BigNumber(2.8e6) }],
      getCertificates: () => [
        {
          type: TyphonTypes.CertificateType.VOTE_DELEGATION,
          cert: {
            stakeCredential: {
              type: TyphonTypes.HashType.ADDRESS,
              hash: Buffer.from(stake.key, "hex"),
            },
            dRep: { type: TyphonTypes.DRepType.ABSTAIN, key: undefined },
          },
        },
      ],
      getWithdrawals: () => [],
      getFee: () => new BigNumber(0.2e6),
      getTransactionHash: () => ({ toString: () => "voteHash" }),
      getAuxiliaryData: () => null,
    } as unknown as TyphonTransaction;
    const optimistic = buildOptimisticOperation(account, unsignedTx, {
      family: "cardano",
      recipient: "",
      amount: new BigNumber(0),
      mode: "send",
      poolId: undefined,
      protocolParams: getProtocolParamsFixture(),
    } as Transaction);

    const confirmedTx: APITransaction = {
      hash: "voteHash",
      fees: "200000",
      timestamp: "2026-01-01T00:00:00.000Z",
      blockHeight: 1000,
      inputs: [{ txId: "in", index: 0, address: "addr", value: "3000000", paymentKey, tokens: [] }],
      outputs: [{ address: "addr", value: "2800000", paymentKey, tokens: [] }],
      certificate: {
        stakeRegistrations: [],
        stakeDeRegistrations: [],
        stakeDelegations: [],
        voteDelegations: [{ index: 0, stakeHex: `e0${stake.key}`, dRepHex: "2" }],
      },
    };
    const confirmed = mapTxToAccountOperation(
      confirmedTx,
      account.id,
      { [paymentKey]: { key: paymentKey } as never },
      { key: stake.key, path: stake.path } as never,
      [],
      { currency: account.currency } as never,
      { stakeKeyDeposit: "2000000" } as never,
    );

    expect(confirmed.type).toBe("DELEGATE_VOTE");
    expect(optimistic.id).toBe(confirmed.id);
  });
});
