import { UpdateYourApp } from "@ledgerhq/ledger-wallet-framework/errors";
import type { SignerContext } from "@ledgerhq/ledger-wallet-framework/signer";
import type { SignOperationEvent } from "@ledgerhq/types-live";
import BigNumber from "bignumber.js";
import { firstValueFrom, lastValueFrom, toArray } from "rxjs";
import { getCardanoAccountFixture } from "./fixtures/accounts";
import { getDelegationFixture } from "./fixtures/delegation";
import { getProtocolParamsFixture } from "./fixtures/protocolParams";
import { buildSignOperation } from "./signOperation";
import type { CardanoAppVersion, CardanoSigner } from "./signer";
import type { VoteTarget } from "./logic/voteTarget";
import type { Transaction } from "./types";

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
});
