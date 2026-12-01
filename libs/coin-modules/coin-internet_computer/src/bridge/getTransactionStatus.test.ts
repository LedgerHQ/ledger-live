import { AmountRequired } from "@ledgerhq/ledger-wallet-framework/errors";
import { Account } from "@ledgerhq/types-live";
import { validateAddress } from "../logic/validation";
import BigNumber from "bignumber.js";
import {
  MAX_FOLLOWEES_PER_TOPIC,
  MAX_HOT_KEYS_PER_NEURON,
  NNS_MAXIMUM_DISSOLVE_DELAY,
  NNS_MINIMUM_DISSOLVE_DELAY,
} from "../consts";
import {
  ICPCreateNeuronWarning,
  ICPDisburseNotAllowed,
  ICPDissolveDelayGTMax,
  ICPDissolveDelayLTCurrent,
  ICPDissolveDelayLTMin,
  ICPDuplicateFollowee,
  ICPFolloweeIsSelf,
  ICPFollowTopicNotAllowed,
  ICPHotKeyAlreadyExists,
  ICPHotKeyIsController,
  ICPInvalidDissolveDelayIncrease,
  ICPInvalidFolloweeId,
  ICPInvalidHotKey,
  ICPInvalidPercentage,
  ICPNeuronNotFound,
  ICPSpawnNotAllowed,
  ICPSplitNotAllowed,
  ICPStakeMaturityNotAllowed,
  ICPStakeMemoNotRecoverable,
  ICPStartDissolvingNotAllowed,
  ICPStopDissolvingNotAllowed,
  ICPTooManyFollowees,
  ICPTooManyHotKeys,
  ICPTopUpBelowMinimumStake,
  InvalidMemoICP,
  NotEnoughTransferAmount,
} from "../errors";
import * as logicValidateMemo from "../logic/validateMemo";
import { ICPAccount, ICPNeuron, NeuronsData, NeuronState, Transaction } from "../types";
import { createMockContext } from "../fixtures/config";
import { DEFAULT_MIN_NEURON_STAKE, DEFAULT_TRANSFER_FEE } from "../tuning";
import { buildGetTransactionStatus } from "./getTransactionStatus";

const getTransactionStatus = buildGetTransactionStatus(createMockContext());

jest.mock("../logic/validation");
jest.mock("../logic/validateMemo");

describe("getTransactionStatus", () => {
  const spiedValidateMemo = logicValidateMemo.validateMemo as jest.Mock;
  const spiedValidateAddress = jest.mocked(validateAddress);

  beforeEach(() => {
    spiedValidateMemo.mockClear();
    spiedValidateAddress.mockClear();

    spiedValidateAddress.mockReturnValue({ isValid: true });
  });

  it("should not set error on transaction when memo is validated", async () => {
    spiedValidateMemo.mockReturnValueOnce(true);

    const account = { currency: { name: "Internet Computer" } } as Account;
    const transaction = {
      type: "send",
      amount: BigNumber(0),
      fees: new BigNumber(DEFAULT_TRANSFER_FEE),
      memo: "random memo for unit test",
    } as Transaction;
    const status = await getTransactionStatus(account, transaction);
    expect(status.errors.transaction).not.toBeDefined();

    expect(spiedValidateMemo).toHaveBeenCalledWith(transaction.memo);
  });

  it("should set error on transaction when memo is invalidated", async () => {
    spiedValidateMemo.mockReturnValueOnce(false);

    const account = { currency: { name: "Internet Computer" } } as Account;
    const transaction = {
      type: "send",
      amount: BigNumber(0),
      fees: new BigNumber(DEFAULT_TRANSFER_FEE),
      memo: "random memo for unit test",
    } as Transaction;
    const status = await getTransactionStatus(account, transaction);
    expect(status.errors.transaction).toBeInstanceOf(InvalidMemoICP);

    expect(spiedValidateMemo).toHaveBeenCalledWith(transaction.memo);
  });

  it("skips memo validation for governance ops (memo is not part of the call payload)", async () => {
    const account = {} as Account;
    const transaction = {
      type: "start_dissolving",
      neuronId: "123",
      amount: BigNumber(0),
      memo: "not a numeric memo",
    } as Transaction;
    const status = await getTransactionStatus(account, transaction);
    expect(status.errors.transaction).not.toBeInstanceOf(InvalidMemoICP);
    expect(spiedValidateMemo).not.toHaveBeenCalled();
  });

  describe("neuron operations", () => {
    const neuron = (over: Partial<ICPNeuron> = {}): ICPNeuron => ({
      id: 7n,
      accountIdentifier: "ab".repeat(32),
      state: NeuronState.Locked,
      dissolveDelaySeconds: BigInt(NNS_MINIMUM_DISSOLVE_DELAY),
      ageSeconds: 0n,
      cachedNeuronStakeE8s: 500_000_000n,
      neuronFeesE8s: 0n,
      maturityE8sEquivalent: 0n,
      stakedMaturityE8sEquivalent: 0n,
      createdTimestampSeconds: 0n,
      dissolveState: { DissolveDelaySeconds: BigInt(NNS_MINIMUM_DISSOLVE_DELAY) },
      hotKeys: [],
      followees: [],
      autoStakeMaturity: false,
      ...over,
    });

    const accountWith = (...neurons: ICPNeuron[]): ICPAccount =>
      ({
        currency: { name: "Internet Computer" },
        freshAddress: "senderaddress",
        freshAddressPath: "44'/223'/0'/0/0",
        balance: new BigNumber(1_000_000_000),
        spendableBalance: new BigNumber(1_000_000_000),
        neurons: new NeuronsData(neurons, 0),
      }) as unknown as ICPAccount;

    const tx = (over: Partial<Transaction>): Transaction =>
      ({ amount: new BigNumber(0), fees: new BigNumber(10000), ...over }) as Transaction;

    // The state is judged from the dissolve state, so a fixture carries the one its state has on the
    // wire: an unlock time already passed once dissolved, still ahead while dissolving.
    const unlockAt = (state: NeuronState) => ({
      WhenDissolvedTimestampSeconds:
        state === NeuronState.Dissolved
          ? 0n
          : BigInt(Math.floor(Date.now() / 1000) + NNS_MAXIMUM_DISSOLVE_DELAY),
    });

    beforeEach(() => spiedValidateMemo.mockReturnValue(true));

    it("warns and rejects a create_neuron below the minimum stake", async () => {
      const status = await getTransactionStatus(
        accountWith(),
        tx({
          type: "create_neuron",
          recipient: "neuronsubaccount",
          amount: new BigNumber(DEFAULT_MIN_NEURON_STAKE - 1),
        }),
      );
      expect(status.errors.amount).toBeInstanceOf(NotEnoughTransferAmount);
      expect(status.warnings.staking).toBeInstanceOf(ICPCreateNeuronWarning);
    });

    it("rejects a neuron operation when the neuron is unknown", async () => {
      const status = await getTransactionStatus(
        accountWith(),
        tx({
          type: "set_dissolve_delay",
          neuronId: "999",
          dissolveDelay: String(NNS_MINIMUM_DISSOLVE_DELAY),
        }),
      );
      expect(status.errors.transaction).toBeInstanceOf(ICPNeuronNotFound);
    });

    it("returns a structured error (not a throw) for a non-integer dissolve delay", async () => {
      const status = await getTransactionStatus(
        accountWith(neuron()),
        tx({ type: "set_dissolve_delay", neuronId: "7", dissolveDelay: "1.5" }),
      );
      expect(status.errors.transaction).toBeInstanceOf(ICPDissolveDelayLTMin);
    });

    it("rejects a dissolve delay above the network maximum", async () => {
      const status = await getTransactionStatus(
        accountWith(neuron()),
        tx({
          type: "set_dissolve_delay",
          neuronId: "7",
          dissolveDelay: String(NNS_MAXIMUM_DISSOLVE_DELAY + 1),
        }),
      );
      expect(status.errors.transaction).toBeInstanceOf(ICPDissolveDelayGTMax);
    });

    // Every surface that reports a bound does it in whole days, so the error carries the day count
    // alongside the seconds. The minimum rounds up and the maximum down, so both stay acceptable to
    // the canister — the two-year maximum is 730.5 days, which has to report as 730, not 731.
    it.each([
      ["1.5", { minSeconds: NNS_MINIMUM_DISSOLVE_DELAY, minDays: 7, count: 7 }],
      [
        String(NNS_MAXIMUM_DISSOLVE_DELAY + 1),
        { maxSeconds: NNS_MAXIMUM_DISSOLVE_DELAY, maxDays: 730, count: 730 },
      ],
    ])(
      "reports the offended bound in days as well as seconds (%s)",
      async (dissolveDelay, bound) => {
        const status = await getTransactionStatus(
          accountWith(neuron()),
          tx({ type: "set_dissolve_delay", neuronId: "7", dissolveDelay }),
        );
        expect(status.errors.transaction).toMatchObject(bound);
      },
    );

    // Reusing ICPDissolveDelayLTMin here quoted a bound the entry never crossed, and rounding its
    // one-second stand-in up to days put "at least 1 days" on screen.
    it.each(["0", "-5", "1.5", "", "abc"])(
      "names the entry rather than the network minimum for an increase of %s",
      async additionalDissolveDelay => {
        const status = await getTransactionStatus(
          accountWith(neuron()),
          tx({ type: "increase_dissolve_delay", neuronId: "7", additionalDissolveDelay }),
        );
        expect(status.errors.transaction).toBeInstanceOf(ICPInvalidDissolveDelayIncrease);
      },
    );

    it("rejects a dissolve delay below the neuron's current delay", async () => {
      const status = await getTransactionStatus(
        accountWith(
          neuron({ dissolveState: { DissolveDelaySeconds: BigInt(NNS_MAXIMUM_DISSOLVE_DELAY) } }),
        ),
        tx({
          type: "set_dissolve_delay",
          neuronId: "7",
          dissolveDelay: String(NNS_MINIMUM_DISSOLVE_DELAY),
        }),
      );
      expect(status.errors.transaction).toBeInstanceOf(ICPDissolveDelayLTCurrent);
    });

    it("rejects an invalid and an already-present hot key", async () => {
      const invalid = await getTransactionStatus(
        accountWith(neuron()),
        tx({ type: "add_hot_key", neuronId: "7", hotKeyToAdd: "not-a-principal" }),
      );
      expect(invalid.errors.transaction).toBeInstanceOf(ICPInvalidHotKey);

      const existing = await getTransactionStatus(
        accountWith(neuron({ hotKeys: ["2vxsx-fae"] })),
        tx({ type: "add_hot_key", neuronId: "7", hotKeyToAdd: "2vxsx-fae" }),
      );
      expect(existing.errors.transaction).toBeInstanceOf(ICPHotKeyAlreadyExists);

      const missing = await getTransactionStatus(
        accountWith(),
        tx({ type: "add_hot_key", neuronId: "7", hotKeyToAdd: "2vxsx-fae" }),
      );
      expect(missing.errors.transaction).toBeInstanceOf(ICPNeuronNotFound);
    });

    it("rejects the neuron's own controller as a hot key", async () => {
      const status = await getTransactionStatus(
        accountWith(neuron({ controller: "2vxsx-fae" })),
        tx({ type: "add_hot_key", neuronId: "7", hotKeyToAdd: "2vxsx-fae" }),
      );
      expect(status.errors.transaction).toBeInstanceOf(ICPHotKeyIsController);
    });

    // The canister refuses the eleventh hot key with ResourceExhausted. The screen withholds Add at
    // the cap, so this is for a snapshot that changed in between.
    it("rejects a hot key past the canister's cap of ten", async () => {
      const holding = (count: number) =>
        neuron({ hotKeys: Array.from({ length: count }, (_, i) => `key-${i}`) });
      const add = (n: ICPNeuron) =>
        getTransactionStatus(
          accountWith(n),
          tx({ type: "add_hot_key", neuronId: "7", hotKeyToAdd: "2vxsx-fae" }),
        );

      expect((await add(holding(MAX_HOT_KEYS_PER_NEURON - 1))).errors.transaction).toBeUndefined();
      const full = await add(holding(MAX_HOT_KEYS_PER_NEURON));
      expect(full.errors.transaction).toBeInstanceOf(ICPTooManyHotKeys);
      expect(full.errors.transaction).toMatchObject({ max: MAX_HOT_KEYS_PER_NEURON });
    });

    // Dissolved is the canister's own check. The fee floor is the ledger's: disburse moves the stake
    // less the fee with the fee on top, so a stake at or under the fee is refused after signing.
    it("rejects a disburse unless the neuron is dissolved and its stake covers the fee", async () => {
      const disburse = (n: ICPNeuron) =>
        getTransactionStatus(accountWith(n), tx({ type: "disburse", neuronId: "7" }));
      const dissolvedWith = (stake: bigint) =>
        neuron({
          state: NeuronState.Dissolved,
          dissolveState: unlockAt(NeuronState.Dissolved),
          cachedNeuronStakeE8s: stake,
        });

      expect((await disburse(neuron())).errors.transaction).toBeInstanceOf(ICPDisburseNotAllowed);
      expect(
        (await disburse(dissolvedWith(BigInt(DEFAULT_TRANSFER_FEE)))).errors.transaction,
      ).toBeInstanceOf(ICPDisburseNotAllowed);
      expect(
        (await disburse(dissolvedWith(BigInt(DEFAULT_TRANSFER_FEE) + 1n))).errors.transaction,
      ).toBeUndefined();
    });

    // The picker offers FOLLOWABLE_TOPICS only; this is the gate for a transaction built any other
    // way. Topic 11 is retired on the canister (refused after signing) and 15–18 are past the Ledger
    // ICP app's cap (refused on the device) — a signature spent either way.
    it("rejects a follow on a topic the canister retired or the device cannot sign", async () => {
      const on = (followTopic: Transaction["followTopic"]) =>
        getTransactionStatus(
          accountWith(neuron()),
          tx({
            type: "follow",
            neuronId: "7",
            ...(followTopic && { followTopic }),
            followeesIds: ["1"],
          }),
        );

      expect((await on("SnsDecentralizationSale")).errors.transaction).toBeInstanceOf(
        ICPFollowTopicNotAllowed,
      );
      expect((await on("ApiBoundaryNodeManagement")).errors.transaction).toBeInstanceOf(
        ICPFollowTopicNotAllowed,
      );
      expect((await on("SnsAndCommunityFund")).errors.transaction).toBeUndefined();
      // Absent means Unspecified, which the builder substitutes.
      expect((await on(undefined)).errors.transaction).toBeUndefined();
    });

    it("rejects an out-of-range spawn percentage", async () => {
      const status = await getTransactionStatus(
        accountWith(neuron()),
        tx({ type: "spawn_neuron_from_maturity", neuronId: "7", percentageToSpawn: "150" }),
      );
      expect(status.errors.transaction).toBeInstanceOf(ICPInvalidPercentage);
    });

    it("rejects a non-integer stake-maturity percentage", async () => {
      const status = await getTransactionStatus(
        accountWith(neuron()),
        tx({ type: "stake_maturity", neuronId: "7", percentageToStake: "33.3" }),
      );
      expect(status.errors.transaction).toBeInstanceOf(ICPInvalidPercentage);
    });

    it("accepts a valid maturity percentage (and an absent one)", async () => {
      const holder = accountWith(
        neuron({ maturityE8sEquivalent: BigInt(DEFAULT_MIN_NEURON_STAKE) }),
      );
      const valid = await getTransactionStatus(
        holder,
        tx({ type: "stake_maturity", neuronId: "7", percentageToStake: "50" }),
      );
      expect(valid.errors.transaction).toBeUndefined();

      const absent = await getTransactionStatus(
        holder,
        tx({ type: "stake_maturity", neuronId: "7" }),
      );
      expect(absent.errors.transaction).toBeUndefined();
    });

    // The screens withhold both commands in these states, so what this catches is a snapshot that
    // changed after the action was offered — a refusal on device costs a signature to discover.
    it("rejects staking maturity in the two states the canister refuses", async () => {
      const inState = (state: NeuronState) =>
        getTransactionStatus(
          accountWith(
            neuron({
              state,
              dissolveState: unlockAt(state),
              maturityE8sEquivalent: BigInt(DEFAULT_MIN_NEURON_STAKE),
            }),
          ),
          tx({ type: "stake_maturity", neuronId: "7" }),
        );

      expect((await inState(NeuronState.Spawning)).errors.transaction).toBeInstanceOf(
        ICPStakeMaturityNotAllowed,
      );
      expect((await inState(NeuronState.Dissolved)).errors.transaction).toBeInstanceOf(
        ICPStakeMaturityNotAllowed,
      );
      expect((await inState(NeuronState.Dissolving)).errors.transaction).toBeUndefined();
    });

    // The snapshot still says Dissolving, but the unlock time has passed, and the canister judges
    // the command from where it stands now. This is what keeps the direct-to-device gate honest.
    it("rejects staking maturity once a dissolving neuron's unlock time has passed", async () => {
      const status = await getTransactionStatus(
        accountWith(
          neuron({
            state: NeuronState.Dissolving,
            dissolveState: unlockAt(NeuronState.Dissolved),
            maturityE8sEquivalent: BigInt(DEFAULT_MIN_NEURON_STAKE),
          }),
        ),
        tx({ type: "stake_maturity", neuronId: "7" }),
      );
      expect(status.errors.transaction).toBeInstanceOf(ICPStakeMaturityNotAllowed);
    });

    // Not a canister rule: staking nothing succeeds there, and reports zero. Refused here because
    // the signature it costs buys nothing.
    it("rejects staking maturity a neuron does not have", async () => {
      const status = await getTransactionStatus(
        accountWith(neuron()),
        tx({ type: "stake_maturity", neuronId: "7" }),
      );
      expect(status.errors.transaction).toBeInstanceOf(ICPStakeMaturityNotAllowed);
    });

    it("rejects a spawn from a spawning neuron and one below the modulation floor", async () => {
      const floor = 105_263_158n; // ceil(DEFAULT_MIN_NEURON_STAKE / 0.95)
      const spawning = await getTransactionStatus(
        accountWith(neuron({ state: NeuronState.Spawning, maturityE8sEquivalent: floor })),
        tx({ type: "spawn_neuron", neuronId: "7" }),
      );
      expect(spawning.errors.transaction).toBeInstanceOf(ICPSpawnNotAllowed);

      const belowFloor = await getTransactionStatus(
        accountWith(neuron({ maturityE8sEquivalent: floor - 1n })),
        tx({ type: "spawn_neuron", neuronId: "7" }),
      );
      expect(belowFloor.errors.transaction).toBeInstanceOf(ICPSpawnNotAllowed);
    });

    // Dissolved stops a stake_maturity but not a spawn, and the share is applied before the floor.
    it("accepts a spawn of half the maturity of a dissolved neuron holding twice the floor", async () => {
      const status = await getTransactionStatus(
        accountWith(
          neuron({
            state: NeuronState.Dissolved,
            dissolveState: unlockAt(NeuronState.Dissolved),
            maturityE8sEquivalent: 210_526_316n,
          }),
        ),
        tx({ type: "spawn_neuron", neuronId: "7", percentageToSpawn: "50" }),
      );
      expect(status.errors.transaction).toBeUndefined();

      const tooSmallShare = await getTransactionStatus(
        accountWith(neuron({ maturityE8sEquivalent: 210_526_316n })),
        tx({ type: "spawn_neuron", neuronId: "7", percentageToSpawn: "49" }),
      );
      expect(tooSmallShare.errors.transaction).toBeInstanceOf(ICPSpawnNotAllowed);
    });

    it("rejects a numeric 0 percentage (0 is out of range, not 'absent')", async () => {
      const status = await getTransactionStatus(
        accountWith(neuron()),
        tx({ type: "stake_maturity", neuronId: "7", percentageToStake: 0 as unknown as string }),
      );
      expect(status.errors.transaction).toBeInstanceOf(ICPInvalidPercentage);
    });

    it("returns a structured error (never throws) for a non-finite split amount", async () => {
      const status = await getTransactionStatus(
        accountWith(neuron({ cachedNeuronStakeE8s: 1_000_000_000n })),
        tx({ type: "split_neuron", neuronId: "7", amount: new BigNumber(NaN) }),
      );
      expect(status.errors.amount).toBeInstanceOf(NotEnoughTransferAmount);
    });

    it("rejects a split when the neuron cannot leave the minimum stake on both halves", async () => {
      const status = await getTransactionStatus(
        accountWith(neuron({ cachedNeuronStakeE8s: BigInt(DEFAULT_MIN_NEURON_STAKE) })),
        tx({
          type: "split_neuron",
          neuronId: "7",
          amount: new BigNumber(DEFAULT_MIN_NEURON_STAKE),
        }),
      );
      expect(status.errors.amount).toBeInstanceOf(ICPSplitNotAllowed);
    });

    it("enforces the split amount range MIN+fee <= amount <= stake-MIN", async () => {
      // 10 ICP stake, no fees → valid amount range [MIN+fee, stake-MIN].
      const at = (amount: number) =>
        getTransactionStatus(
          accountWith(neuron({ cachedNeuronStakeE8s: 1_000_000_000n })),
          tx({ type: "split_neuron", neuronId: "7", amount: new BigNumber(amount) }),
        );
      const min = DEFAULT_MIN_NEURON_STAKE + DEFAULT_TRANSFER_FEE;
      const max = 1_000_000_000 - DEFAULT_MIN_NEURON_STAKE;

      expect((await at(max)).errors.amount).toBeUndefined();
      expect((await at(max + 1)).errors.amount).toBeInstanceOf(ICPSplitNotAllowed);
      expect((await at(min)).errors.amount).toBeUndefined();
      expect((await at(min - 1)).errors.amount).toBeInstanceOf(NotEnoughTransferAmount);
    });

    it("rejects an increase_stake whose stake nonce is not recoverable (no memo)", async () => {
      const status = await getTransactionStatus(
        accountWith(),
        tx({ type: "increase_stake", recipient: "cd".repeat(32), amount: new BigNumber(1000) }),
      );
      expect(status.errors.transaction).toBeInstanceOf(ICPStakeMemoNotRecoverable);
    });

    it("accepts an increase_stake once the recovered nonce is present", async () => {
      const status = await getTransactionStatus(
        accountWith(),
        tx({
          type: "increase_stake",
          recipient: "cd".repeat(32),
          amount: new BigNumber(1000),
          stakeNonce: "42",
        }),
      );
      expect(status.errors.transaction).not.toBeInstanceOf(ICPStakeMemoNotRecoverable);
    });

    // refresh_neuron refuses a balance under the minimum stake once the transfer has settled, so the
    // floor is the neuron's balance plus the amount — read from the spend, since "send max" leaves
    // the transaction's own amount at zero.
    describe("increase_stake floor", () => {
      const halfFunded = () =>
        accountWith(neuron({ cachedNeuronStakeE8s: BigInt(DEFAULT_MIN_NEURON_STAKE / 2) }));
      const topUp = (over: Partial<Transaction>) =>
        tx({
          type: "increase_stake",
          neuronId: "7",
          recipient: "cd".repeat(32),
          stakeNonce: "42",
          ...over,
        });

      it("refuses a top-up that leaves the neuron under the minimum, naming the shortfall", async () => {
        const status = await getTransactionStatus(
          halfFunded(),
          topUp({ amount: new BigNumber(DEFAULT_MIN_NEURON_STAKE / 2 - 1) }),
        );
        expect(status.errors.amount).toBeInstanceOf(ICPTopUpBelowMinimumStake);
        expect(status.errors.amount).toMatchObject({ missing: "0.5" });
      });

      it("accepts a top-up that reaches the minimum exactly", async () => {
        const status = await getTransactionStatus(
          halfFunded(),
          topUp({ amount: new BigNumber(DEFAULT_MIN_NEURON_STAKE / 2) }),
        );
        expect(status.errors.amount).toBeUndefined();
      });

      it("judges a send-max top-up on the amount that will actually move", async () => {
        const status = await getTransactionStatus(
          halfFunded(),
          topUp({ amount: new BigNumber(0), useAllAmount: true }),
        );
        expect(status.errors.amount).toBeUndefined();
      });

      it("leaves an empty amount to AmountRequired", async () => {
        const status = await getTransactionStatus(
          halfFunded(),
          topUp({ amount: new BigNumber(0) }),
        );
        expect(status.errors.amount).toBeInstanceOf(AmountRequired);
      });
    });

    describe("follow list", () => {
      const follow = (followeesIds: string[]) =>
        getTransactionStatus(
          accountWith(neuron()),
          tx({ type: "follow", neuronId: "7", followTopic: "Governance", followeesIds }),
        );

      it("accepts a list at the cap and refuses one past it, quoting the cap", async () => {
        const overCap = Array.from({ length: MAX_FOLLOWEES_PER_TOPIC + 1 }, (_, i) =>
          String(i + 10),
        );
        expect((await follow(overCap.slice(1))).errors.transaction).toBeUndefined();
        const past = await follow(overCap);
        expect(past.errors.transaction).toBeInstanceOf(ICPTooManyFollowees);
        expect(past.errors.transaction).toMatchObject({ max: MAX_FOLLOWEES_PER_TOPIC });
      });

      it.each(["0", "-1", "1.5", "12a3", "0x10", " 5", "", String(2n ** 64n)])(
        "refuses the followee id %p before signing",
        async id => {
          const status = await follow(["1", id]);
          expect(status.errors.transaction).toBeInstanceOf(ICPInvalidFolloweeId);
          expect(status.errors.transaction).toMatchObject({ id });
        },
      );

      it("accepts the largest id a nat64 holds", async () => {
        expect((await follow([String(2n ** 64n - 1n)])).errors.transaction).toBeUndefined();
      });

      it("refuses a neuron listed twice under any spelling, naming it canonically", async () => {
        const status = await follow(["9", "009"]);
        expect(status.errors.transaction).toBeInstanceOf(ICPDuplicateFollowee);
        expect(status.errors.transaction).toMatchObject({ id: "9" });
        expect((await follow(["9", "8"])).errors.transaction).toBeUndefined();
      });

      it.each(["7", "007"])("refuses the neuron itself as a followee, spelled %p", async id => {
        const status = await follow(["1", id]);
        expect(status.errors.transaction).toBeInstanceOf(ICPFolloweeIsSelf);
        expect(status.errors.transaction).toMatchObject({ id: "7" });
      });

      it("accepts an empty list, which clears the topic", async () => {
        expect((await follow([])).errors.transaction).toBeUndefined();
      });
    });

    describe("dissolve transitions", () => {
      const inState = (state: NeuronState) =>
        neuron({
          state,
          dissolveState:
            state === NeuronState.Locked
              ? { DissolveDelaySeconds: BigInt(NNS_MINIMUM_DISSOLVE_DELAY) }
              : unlockAt(state),
        });
      const submit = (type: "start_dissolving" | "stop_dissolving", n: ICPNeuron) =>
        getTransactionStatus(accountWith(n), tx({ type, neuronId: "7" }));

      it("lets only a locked neuron start dissolving", async () => {
        const locked = await submit("start_dissolving", inState(NeuronState.Locked));
        expect(locked.errors.transaction).toBeUndefined();
        const dissolving = await submit("start_dissolving", inState(NeuronState.Dissolving));
        expect(dissolving.errors.transaction).toBeInstanceOf(ICPStartDissolvingNotAllowed);
        const dissolved = await submit("start_dissolving", inState(NeuronState.Dissolved));
        expect(dissolved.errors.transaction).toBeInstanceOf(ICPStartDissolvingNotAllowed);
      });

      it("lets only a dissolving neuron stop dissolving", async () => {
        const dissolving = await submit("stop_dissolving", inState(NeuronState.Dissolving));
        expect(dissolving.errors.transaction).toBeUndefined();
        const locked = await submit("stop_dissolving", inState(NeuronState.Locked));
        expect(locked.errors.transaction).toBeInstanceOf(ICPStopDissolvingNotAllowed);
        const dissolved = await submit("stop_dissolving", inState(NeuronState.Dissolved));
        expect(dissolved.errors.transaction).toBeInstanceOf(ICPStopDissolvingNotAllowed);
      });

      it("refuses to stop dissolving a spawning neuron, which reads as dissolving", async () => {
        const status = await submit("stop_dissolving", inState(NeuronState.Spawning));
        expect(status.errors.transaction).toBeInstanceOf(ICPStopDissolvingNotAllowed);
      });

      it("refuses to stop dissolving once the unlock time has passed", async () => {
        const stale = neuron({
          state: NeuronState.Dissolving,
          dissolveState: unlockAt(NeuronState.Dissolved),
        });
        expect((await submit("stop_dissolving", stale)).errors.transaction).toBeInstanceOf(
          ICPStopDissolvingNotAllowed,
        );
      });
    });

    it.each([
      "start_dissolving",
      "stop_dissolving",
      "auto_stake_maturity",
      "refresh_voting_power",
    ] as const)("rejects %s with no neuronId", async type => {
      const status = await getTransactionStatus(accountWith(), tx({ type }));
      expect(status.errors.transaction).toBeInstanceOf(ICPNeuronNotFound);
    });

    it("charges no ledger fee for a governance operation", async () => {
      const status = await getTransactionStatus(
        accountWith(neuron()),
        tx({ type: "start_dissolving", neuronId: "7" }),
      );
      expect(status.estimatedFees.toString()).toBe("0");
      expect(status.errors).toEqual({});
    });
  });
});
