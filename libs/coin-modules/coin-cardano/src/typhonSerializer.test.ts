import { types as TyphonTypes } from "@stricahq/typhonjs";
import BigNumber from "bignumber.js";
import { buildTransaction } from "./buildTransaction";
import { getCardanoAccountFixture } from "./fixtures/accounts";
import { getDelegationFixture } from "./fixtures/delegation";
import { getProtocolParamsFixture } from "./fixtures/protocolParams";
import {
  ABSTAIN_VOTE_TARGET,
  NO_CONFIDENCE_VOTE_TARGET,
  type VoteTarget,
} from "./logic/voteTarget";
import type { SignerDRep } from "./signer";
import typhonSerializer from "./typhonSerializer";
import type { Transaction } from "./types";

const ONES = "11".repeat(28);
const ZEROS = "00".repeat(28);
const STAKE_KEY_PATH = "1852'/1815'/0'/2/0";

const voteTx = (voteTarget: VoteTarget): Transaction => ({
  family: "cardano",
  recipient: "",
  amount: new BigNumber(0),
  mode: "voteDelegate",
  poolId: undefined,
  protocolParams: getProtocolParamsFixture(),
  voteTarget,
});

describe("typhonSerializer", () => {
  describe.each<[string, VoteTarget, SignerDRep]>([
    [
      "a key DRep",
      { type: "drep", dRepId: "drep1ygg3zyg3zyg3zyg3zyg3zyg3zyg3zyg3zyg3zyg3zyg3zyg42v5vz" },
      { type: "KEY_HASH", keyHashHex: ONES },
    ],
    [
      "a script DRep",
      { type: "drep", dRepId: "drep1yvqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqq770f95" },
      { type: "SCRIPT_HASH", scriptHashHex: ZEROS },
    ],
    ["Always Abstain", ABSTAIN_VOTE_TARGET, { type: "ABSTAIN" }],
    ["Always No Confidence", NO_CONFIDENCE_VOTE_TARGET, { type: "NO_CONFIDENCE" }],
  ])("a vote delegation to %s", (_name, voteTarget, dRep) => {
    const voteCertificate = {
      type: "VOTE_DELEGATION",
      params: { stakeCredential: { keyPath: STAKE_KEY_PATH }, dRep },
    };

    it("serializes the vote delegation certificate", async () => {
      const account = getCardanoAccountFixture({ delegation: getDelegationFixture() });
      const serialized = typhonSerializer(await buildTransaction(account, voteTx(voteTarget)), 0);

      expect(serialized.certificates).toEqual([voteCertificate]);
      expect(serialized.withdrawals).toEqual([]);
    });

    it("serializes the stake key registration first when the key is not registered", async () => {
      const account = getCardanoAccountFixture({ delegation: undefined });
      const serialized = typhonSerializer(await buildTransaction(account, voteTx(voteTarget)), 0);

      expect(serialized.certificates).toEqual([
        {
          type: "REGISTRATION",
          params: {
            stakeCredential: { keyPath: STAKE_KEY_PATH },
            deposit: getProtocolParamsFixture().stakeKeyDeposit,
          },
        },
        voteCertificate,
      ]);
    });

    it.each([
      ["a registered", getDelegationFixture()],
      ["an unregistered", undefined],
    ])(
      "carries the body fee, ttl, inputs and outputs for %s stake key",
      async (_keyState, delegation) => {
        const account = getCardanoAccountFixture({ delegation });
        const typhonTx = await buildTransaction(account, voteTx(voteTarget));
        const serialized = typhonSerializer(typhonTx, 0);

        expect(serialized.fee).toBe(typhonTx.getFee().toString());
        expect(serialized.ttl).toBe(typhonTx.getTTL()?.toString());
        expect(serialized.inputs).toEqual(
          typhonTx.getInputs().map(i => {
            const { chain, index } = (i.address.paymentCredential as TyphonTypes.HashCredential)
              .bipPath as TyphonTypes.BipPath;
            return {
              txHashHex: i.txId,
              outputIndex: i.index,
              path: `1852'/1815'/0'/${chain}/${index}`,
            };
          }),
        );
        // A vote transaction has a single output: the change back to the account.
        const [change] = typhonTx.getOutputs();
        const { chain, index } = (
          (change.address as TyphonTypes.ShelleyAddress)
            .paymentCredential as TyphonTypes.HashCredential
        ).bipPath as TyphonTypes.BipPath;
        expect(serialized.outputs).toEqual([
          expect.objectContaining({
            amount: change.amount.toString(),
            destination: {
              isDeviceOwnedAddress: true,
              params: {
                spendingPath: `1852'/1815'/0'/${chain}/${index}`,
                stakingPath: STAKE_KEY_PATH,
              },
            },
          }),
        ]);
      },
    );
  });
});
