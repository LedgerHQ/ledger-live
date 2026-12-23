import BigNumber from "bignumber.js";
import { filter, firstValueFrom } from "rxjs";
import { MultiversXMinUndelegatedAmountError } from "../errors";
import { getAccountNonce, getFees, getNetworkConfig } from "../network";
import {
  buildAccount,
  buildDelegation,
  buildTransaction,
  DELEGATION_CONTRACT,
} from "../test/fixtures";
import type { Transaction } from "../types";
import { buildAccountBridge } from "./js";

jest.mock("../network", () => {
  return {
    getFees: jest.fn(),
    getAccountNonce: jest.fn(),
    getNetworkConfig: jest.fn(),
  };
});

const ONE_EGLD = new BigNumber("1000000000000000000");
const FEES = new BigNumber(61000);
const signer = { setAddress: jest.fn(), sign: jest.fn() };
const bridge = buildAccountBridge((_deviceId, fn) => fn(signer as never));
const account = buildAccount({ delegations: [buildDelegation("2000000000000000000")] });

const MODES = [
  ["undelegate", "unDelegate"],
  ["unDelegate", "unDelegate"],
  ["claimReward", "claimRewards"],
  ["claimRewards", "claimRewards"],
  ["compoundReward", "reDelegateRewards"],
  ["reDelegateRewards", "reDelegateRewards"],
] as const;

function makeStakingTransaction(mode: string, amount = ONE_EGLD) {
  return buildTransaction({
    amount,
    mode: mode as Transaction["mode"],
    recipient: DELEGATION_CONTRACT,
  });
}

function decodeData(data = "") {
  return Buffer.from(data, "base64").toString();
}

describe("legacy account bridge transaction modes", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.mocked(getFees).mockResolvedValue(FEES);
    jest.mocked(getAccountNonce).mockResolvedValue(3);
    jest.mocked(getNetworkConfig).mockResolvedValue({ ChainID: "1", MinGasLimit: 50000 } as never);
    signer.sign.mockResolvedValue({ signature: Buffer.from("signature") });
  });

  it.each(MODES)(
    "prepares %s as %s and returns the mode it was given",
    async (mode, multiversxMode) => {
      const prepared = await bridge.prepareTransaction(account, makeStakingTransaction(mode));

      expect(prepared.mode).toBe(mode);
      expect(decodeData(prepared.data).split("@")[0]).toBe(multiversxMode);
    },
  );

  it.each(["claimReward", "claimRewards", "compoundReward", "reDelegateRewards"])(
    "requires no amount for %s",
    async mode => {
      const status = await bridge.getTransactionStatus(
        account,
        makeStakingTransaction(mode, new BigNumber(0)),
      );

      expect(status.errors).toEqual({});
    },
  );

  it.each(["undelegate", "unDelegate"])("checks the undelegated minimum for %s", async mode => {
    const status = await bridge.getTransactionStatus(
      account,
      makeStakingTransaction(mode, new BigNumber(1)),
    );

    expect(status.errors.amount).toBeInstanceOf(MultiversXMinUndelegatedAmountError);
  });

  it.each(MODES)("estimates the fees of %s as %s", async (mode, multiversxMode) => {
    await bridge.estimateMaxSpendable({ account, transaction: makeStakingTransaction(mode) });

    expect(getFees).toHaveBeenCalledTimes(1);
    expect(getFees).toHaveBeenCalledWith(expect.objectContaining({ mode: multiversxMode }));
  });

  it.each([
    ["undelegate", "UNDELEGATE"],
    ["unDelegate", "UNDELEGATE"],
    ["claimReward", "REWARD"],
    ["claimRewards", "REWARD"],
    ["compoundReward", "DELEGATE"],
    ["reDelegateRewards", "DELEGATE"],
  ])("signs %s into a pending %s row that records only the fee", async (mode, type) => {
    const prepared = await bridge.prepareTransaction(account, makeStakingTransaction(mode));

    const events = bridge.signOperation({ account, transaction: prepared, deviceId: "" });
    const event = await firstValueFrom(events.pipe(filter(e => e.type === "signed")));

    expect(event.type === "signed" && event.signedOperation.operation).toEqual(
      expect.objectContaining({ type, value: FEES }),
    );
  });
});
