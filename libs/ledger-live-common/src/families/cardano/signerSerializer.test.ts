import {
  CertificateType,
  CredentialParamsType,
  DeviceVersionUnsupported,
  DRepParams,
  DRepParamsType,
  Networks,
} from "@cardano-foundation/ledgerjs-hw-app-cardano";
import { parseSignTransactionRequest } from "@cardano-foundation/ledgerjs-hw-app-cardano/dist/parsing/transaction";
import { ensureSignTxRequestSupported } from "@cardano-foundation/ledgerjs-hw-app-cardano/dist/validation/requestCompatibility";
import { buildTransaction } from "@ledgerhq/coin-cardano/buildTransaction";
import { getCardanoAccountFixture } from "@ledgerhq/coin-cardano/fixtures/accounts";
import { getDelegationFixture } from "@ledgerhq/coin-cardano/fixtures/delegation";
import { getProtocolParamsFixture } from "@ledgerhq/coin-cardano/fixtures/protocolParams";
import type { VoteTarget } from "@ledgerhq/coin-cardano/logic/voteTarget";
import typhonSerializer from "@ledgerhq/coin-cardano/typhonSerializer";
import type { Transaction } from "@ledgerhq/coin-cardano/types";
import BigNumber from "bignumber.js";
import signerSerializer from "./signerSerializer";

const ONES = "11".repeat(28);
const ZEROS = "00".repeat(28);
const STAKE_KEY_PATH = [1852 + 0x80000000, 1815 + 0x80000000, 0x80000000, 2, 0];
const APP_8_0_10 = { major: 8, minor: 0, patch: 10, flags: { isDebug: false, isAppXS: false } };

const targets: Array<[string, VoteTarget, DRepParams]> = [
  [
    "a key DRep",
    { type: "drep", dRepId: "drep1ygg3zyg3zyg3zyg3zyg3zyg3zyg3zyg3zyg3zyg3zyg3zyg42v5vz" },
    { type: DRepParamsType.KEY_HASH, keyHashHex: ONES },
  ],
  [
    "a script DRep",
    { type: "drep", dRepId: "drep1yvqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqq770f95" },
    { type: DRepParamsType.SCRIPT_HASH, scriptHashHex: ZEROS },
  ],
  ["Always Abstain", { type: "abstain" }, { type: DRepParamsType.ABSTAIN }],
  ["Always No Confidence", { type: "noConfidence" }, { type: DRepParamsType.NO_CONFIDENCE }],
];

const signRequestFor = async (voteTarget: VoteTarget, registered: boolean) => {
  const account = getCardanoAccountFixture({
    delegation: registered ? getDelegationFixture() : undefined,
  });
  const transaction: Transaction = {
    family: "cardano",
    recipient: "",
    amount: new BigNumber(0),
    mode: "voteDelegate",
    poolId: undefined,
    protocolParams: getProtocolParamsFixture(),
    voteTarget,
  };
  const typhonTx = await buildTransaction(account, transaction);
  return {
    typhonTx,
    request: signerSerializer(Networks.Testnet, typhonSerializer(typhonTx, account.index)),
  };
};

describe("signerSerializer", () => {
  describe.each(targets)("a vote delegation to %s", (_name, voteTarget, dRep) => {
    const stakeCredential = { type: CredentialParamsType.KEY_PATH, keyPath: STAKE_KEY_PATH };

    it.each([
      ["a registered stake key", true],
      ["an unregistered stake key", false],
    ])("builds a request the Cardano app 8.0.10 accepts, for %s", async (_keyState, registered) => {
      const { typhonTx, request } = await signRequestFor(voteTarget, registered);

      const parsed = parseSignTransactionRequest(request);
      expect(() => ensureSignTxRequestSupported(APP_8_0_10, parsed)).not.toThrow();

      expect(request.tx.fee).toBe(typhonTx.getFee().toString());
      expect(request.tx.ttl).toBe(typhonTx.getTTL()?.toString());
      expect(request.tx.withdrawals).toEqual([]);
      expect(request.tx.certificates).toEqual([
        ...(registered
          ? []
          : [
              {
                type: CertificateType.STAKE_REGISTRATION_CONWAY,
                params: {
                  stakeCredential,
                  deposit: getProtocolParamsFixture().stakeKeyDeposit,
                },
              },
            ]),
        { type: CertificateType.VOTE_DELEGATION, params: { stakeCredential, dRep } },
      ]);
    });
  });

  it("builds a request that an app without Conway support refuses", async () => {
    const { request } = await signRequestFor({ type: "abstain" }, true);
    const app6 = { ...APP_8_0_10, major: 6, minor: 1, patch: 0 };

    expect(() => ensureSignTxRequestSupported(app6, parseSignTransactionRequest(request))).toThrow(
      DeviceVersionUnsupported,
    );
  });
});
