import { UpdateYourApp } from "@ledgerhq/ledger-wallet-framework/errors";
import { Decoder } from "@stricahq/cbors";
import type { SignerContext } from "@ledgerhq/ledger-wallet-framework/signer";
import type { SignOperationEvent } from "@ledgerhq/types-live";
import BigNumber from "bignumber.js";
import { firstValueFrom, lastValueFrom, toArray } from "rxjs";
import { CardanoVoteDelegationRequired } from "./errors";
import { getCardanoAccountFixture } from "./fixtures/accounts";
import { getClaimAccountFixture, getClaimRewardTransactionFixture } from "./fixtures/claimReward";
import { getDelegationFixture } from "./fixtures/delegation";
import { getProtocolParamsFixture } from "./fixtures/protocolParams";
import { getExtendedPublicKeyFromHex } from "./logic";
import { buildSignOperation } from "./signOperation";
import type { CardanoAppVersion, CardanoSigner } from "./signer";
import type { VoteTarget } from "./logic/voteTarget";
import type { CardanoAccount, Transaction } from "./types";

const buildSigner = (version: CardanoAppVersion) => ({
  getAddress: jest.fn(),
  getPublicKey: jest.fn(),
  getAppVersion: jest.fn().mockResolvedValue(version),
  sign: jest.fn().mockResolvedValue({ txHashHex: "", witnesses: [] }),
});

const run = (signer: CardanoSigner, transaction: Transaction) => {
  const signerContext = ((_deviceId: string, fn: (s: CardanoSigner) => unknown) =>
    fn(signer)) as unknown as SignerContext<CardanoSigner>;
  const account = getCardanoAccountFixture({ delegation: getDelegationFixture() });
  account.currency = { ...account.currency, managerAppName: "Cardano ADA" };
  account.cardanoResources.protocolParams = getProtocolParamsFixture();
  return buildSignOperation(signerContext)({ account, deviceId: "", transaction });
};

const DREP_TARGET: VoteTarget = {
  type: "drep",
  dRepId: "drep1ygg3zyg3zyg3zyg3zyg3zyg3zyg3zyg3zyg3zyg3zyg3zyg42v5vz",
};

const tx = (mode: Transaction["mode"], voteTarget: VoteTarget = DREP_TARGET): Transaction => ({
  family: "cardano",
  recipient: "",
  amount: new BigNumber(0),
  fees: new BigNumber(200_000),
  mode,
  poolId:
    mode === "delegate" ? "7df262feae9201d1b2e32d4c825ca91b29fbafb2b8e556f6efb7f549" : undefined,
  protocolParams: getProtocolParamsFixture(),
  ...(mode === "voteDelegate" && { voteTarget }),
});

describe("signOperation", () => {
  it.each([
    ["8.0.9", { major: 8, minor: 0, patch: 9 }],
    ["7.1.4", { major: 7, minor: 1, patch: 4 }],
  ])(
    "refuses a vote delegation to a DRep on Cardano app %s before signing",
    async (_name, version) => {
      const signer = buildSigner(version);

      const error = await lastValueFrom(run(signer, tx("voteDelegate"))).catch(e => e);

      expect(error).toBeInstanceOf(UpdateYourApp);
      expect(error.managerAppName).toBe("Cardano ADA");
      expect(signer.sign).not.toHaveBeenCalled();
    },
  );

  it.each([
    ["8.0.10", { major: 8, minor: 0, patch: 10 }],
    ["8.1.0", { major: 8, minor: 1, patch: 0 }],
    ["9.0.0", { major: 9, minor: 0, patch: 0 }],
  ])("signs a vote delegation to a DRep on Cardano app %s", async (_name, version) => {
    const signer = buildSigner(version);

    const events: SignOperationEvent[] = await lastValueFrom(
      run(signer, tx("voteDelegate")).pipe(toArray()),
    );

    expect(signer.sign).toHaveBeenCalledTimes(1);
    const signed = events.find(e => e.type === "signed");
    expect(signed?.type === "signed" && signed.signedOperation.operation.type).toBe(
      "DELEGATE_VOTE",
    );
  });

  it.each(["abstain", "noConfidence"] as const)(
    "sends a vote for %s to an app older than 8.0.10, which has no DRep ID to show",
    async type => {
      const signer = buildSigner({ major: 7, minor: 1, patch: 4 });

      await lastValueFrom(run(signer, tx("voteDelegate", { type })).pipe(toArray()));

      expect(signer.sign).toHaveBeenCalledTimes(1);
    },
  );

  it("does not check the app version for a pool delegation", async () => {
    const signer = buildSigner({ major: 7, minor: 0, patch: 0 });

    await firstValueFrom(run(signer, tx("delegate")).pipe(toArray()));

    expect(signer.getAppVersion).not.toHaveBeenCalled();
    expect(signer.sign).toHaveBeenCalledTimes(1);
  });

  describe("reward claim", () => {
    const signClaim = (signer: CardanoSigner, account: CardanoAccount) =>
      lastValueFrom(
        buildSignOperation(((_deviceId: string, fn: (s: CardanoSigner) => unknown) =>
          fn(signer)) as unknown as SignerContext<CardanoSigner>)({
          account,
          deviceId: "",
          transaction: getClaimRewardTransactionFixture(),
        }).pipe(toArray()),
      );

    it("sends the withdrawal to the device and signs with the payment and stake keys", async () => {
      const account = getClaimAccountFixture({ rewards: 5e6 });
      const signer = buildSigner({ major: 7, minor: 1, patch: 4 });
      const paymentSignature = "11".repeat(64);
      const stakeSignature = "22".repeat(64);
      signer.sign.mockResolvedValue({
        txHashHex: "",
        witnesses: [
          { path: [1852, 1815, 0, 0, 0], witnessSignatureHex: paymentSignature },
          { path: [1852, 1815, 0, 2, 0], witnessSignatureHex: stakeSignature },
        ],
      });

      const events = await signClaim(signer, account);

      expect(signer.sign.mock.calls[0][0].transaction).toMatchObject({
        inputs: [{ path: "1852'/1815'/0'/0/0" }],
        certificates: [],
        withdrawals: [{ stakeCredential: { keyPath: "1852'/1815'/0'/2/0" }, amount: "5000000" }],
      });
      const signed = events.find(e => e.type === "signed");
      const signature = signed?.type === "signed" ? signed.signedOperation.signature : "";
      const accountKey = getExtendedPublicKeyFromHex(account.xpub as string);
      const publicKeyHex = (chain: number) =>
        Buffer.from(accountKey.derive(chain).derive(0).toPublicKey().toBytes()).toString("hex");
      const [, witnessSet] = Decoder.decode(Buffer.from(signature, "hex")).value;
      const witnesses = Array.from(witnessSet.get(0) as Iterable<Buffer[]>, pair =>
        Array.from(pair, bytes => bytes.toString("hex")),
      );
      expect(witnesses).toEqual([
        [publicKeyHex(0), paymentSignature],
        [publicKeyHex(2), stakeSignature],
      ]);
    });

    it("signs when the vote delegation status is unknown", async () => {
      const signer = buildSigner({ major: 8, minor: 0, patch: 11 });
      const dRepHex = "22008e918639050ec8b708e5d8ff5224595098a28f0fc6671c66e292ab";

      await signClaim(signer, getClaimAccountFixture({ delegation: { dRepHex } }));

      expect(signer.sign).toHaveBeenCalledTimes(1);
    });

    it("never opens the device session without a vote delegation in effect", async () => {
      const signerContext = jest.fn();
      const signOperation = buildSignOperation(signerContext);

      await expect(
        lastValueFrom(
          signOperation({
            account: getClaimAccountFixture({ delegation: { dRepHex: undefined } }),
            deviceId: "",
            transaction: getClaimRewardTransactionFixture(),
          }),
        ),
      ).rejects.toBeInstanceOf(CardanoVoteDelegationRequired);

      expect(signerContext).not.toHaveBeenCalled();
    });
  });
});
