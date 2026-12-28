import type {
  StakingTransactionIntent,
  StringMemo,
  TransactionIntent,
} from "@ledgerhq/coin-module-framework/api/index";
import { cardanoCoinConfig as config } from "../fixtures/config";
import { address as TyphonAddress, types as TyphonTypes } from "@stricahq/typhonjs";
import BigNumber from "bignumber.js";
import { APITransaction } from "../api/api-types";
import { getAllTransactionsByKeys } from "../api/fetchTransactions";
import { getDelegationInfo } from "../api/getDelegationInfo";
import { fetchDRepList } from "../api/getDReps";
import { fetchNetworkInfo } from "../api/getNetworkInfo";
import { getProtocolParamsFixture } from "../fixtures/protocolParams";
import { extractPaymentKeyFromAddress, extractStakeKeyFromAddress } from "../utils";
import { CardanoMinAmountError, CardanoVoteDelegationRequired } from "../errors";
import { buildUnsignedTransaction, craftTransaction } from "./craftTransaction";

jest.mock("../api/fetchTransactions");
jest.mock("../api/getDelegationInfo");
jest.mock("../api/getDReps");
jest.mock("../api/getNetworkInfo");

const mockFetchTxs = jest.mocked(getAllTransactionsByKeys);
const mockGetDelegation = jest.mocked(getDelegationInfo);
const mockFetchNetworkInfo = jest.mocked(fetchNetworkInfo);
const mockFetchDReps = jest.mocked(fetchDRepList);

// getAllTransactionsByKeys returns the paginated result shape; craftTransaction only reads the
// transaction list, so wrap a plain list with a dummy blockHeight in the tests.
const paged = (transactions: APITransaction[]) => ({ transactions, blockHeight: 1 });

// Real mainnet base addresses; Typhon parses them for real.
const SENDER =
  "addr1q8mgw8geggkl2hs0m6rq3pgt69uxttpqcgu6euxje5tt6plxjtjrnskhhtt03g6l3sr98p9t8mtlajr26vmwjzep77pqxn8cms";
const RECIPIENT =
  "addr1qxqm3nxwzf70ke9jqa2zrtrevjznpv6yykptxnv34perjc8a7zgxmpv5pgk4hhhe0m9kfnlsf5pt7d2ahkxaul2zygrq3nura9";
const PAYMENT_KEY = extractPaymentKeyFromAddress(SENDER);
const POLICY_ID = "a".repeat(56);
const POOL_HASH = "b".repeat(56);
const REWARD_ADDRESS_HEX = new TyphonAddress.RewardAddress(TyphonTypes.NetworkId.MAINNET, {
  hash: Buffer.from(extractStakeKeyFromAddress(SENDER) as string, "hex"),
  type: TyphonTypes.HashType.ADDRESS,
}).getHex();
const DREP_HEX = "22008e918639050ec8b708e5d8ff5224595098a28f0fc6671c66e292ab";
const OTHER_DREP_HEX = `22${"c".repeat(56)}`;
const REGISTERED_AT = "2026-08-11T12:33:00.000Z";
const BEFORE_REGISTRATION = "2026-06-01T00:00:00.000Z";
const AFTER_REGISTRATION = "2026-09-21T18:17:19.000Z";

function makeTx(partial: Partial<APITransaction>): APITransaction {
  return {
    fees: "0",
    hash: "tx-hash",
    timestamp: "1700000000",
    blockHeight: 1,
    inputs: [],
    outputs: [],
    certificate: { stakeRegistrations: [], stakeDeRegistrations: [], stakeDelegations: [] },
    ...partial,
  };
}

function output(value: string, tokens: APITransaction["outputs"][number]["tokens"] = []) {
  return { address: SENDER, value, paymentKey: PAYMENT_KEY, tokens };
}

function sendIntent(over: Partial<TransactionIntent> = {}): TransactionIntent<StringMemo> {
  return {
    intentType: "transaction",
    type: "send",
    sender: SENDER,
    recipient: RECIPIENT,
    amount: 2_000_000n,
    asset: { type: "native" },
    ...over,
  } as TransactionIntent<StringMemo>;
}

function stakeIntent(
  over: Partial<StakingTransactionIntent> = {},
): StakingTransactionIntent<StringMemo> {
  return {
    intentType: "staking",
    type: "delegate",
    sender: SENDER,
    recipient: SENDER,
    amount: 0n,
    asset: { type: "native" },
    mode: "delegate",
    valAddress: POOL_HASH,
    ...over,
  } as StakingTransactionIntent<StringMemo>;
}

const registeredDelegation = (over: Record<string, unknown> = {}) => ({
  status: true,
  deposit: "2000000",
  poolId: "pool1old",
  dRepHex: undefined,
  ticker: undefined,
  name: undefined,
  rewards: new BigNumber(0),
  ...over,
});

beforeEach(() => {
  jest.clearAllMocks();
  mockFetchNetworkInfo.mockResolvedValue({ protocolParams: getProtocolParamsFixture() });
  mockGetDelegation.mockResolvedValue(undefined);
  mockFetchTxs.mockResolvedValue(paged([makeTx({ hash: "a", outputs: [output("10000000")] })]));
});

describe("craftTransaction", () => {
  it("serializes the unsigned tx to a hex payload and reports the resolved fee", async () => {
    const { transaction, details } = await craftTransaction(config, "cardano", sendIntent());

    expect(transaction).toMatch(/^[0-9a-f]+$/);
    expect(new BigNumber(details?.fees as string).gt(0)).toBe(true);
  });
});

describe("buildUnsignedTransaction — native ADA", () => {
  it("adds a recipient output and lets Typhon return change to the sender", async () => {
    const tx = await buildUnsignedTransaction(config, "cardano", sendIntent());

    expect(mockFetchTxs).toHaveBeenCalledWith(config, [PAYMENT_KEY], 0);
    expect(tx.getInputs()).toHaveLength(1);
    expect(tx.getOutputs()).toHaveLength(2); // recipient + change
    expect(tx.getFee().gt(0)).toBe(true);
  });

  it("sends the whole balance to the recipient (no change output) when useAllAmount is set", async () => {
    const tx = await buildUnsignedTransaction(
      config,
      "cardano",
      sendIntent({ useAllAmount: true }),
    );

    expect(tx.getOutputs()).toHaveLength(1); // recipient is the sole sink
  });

  it("sweeps every UTXO to the recipient on send-all (not just the first selected)", async () => {
    // Typhon does minimal coin selection over the available inputs; a sweep must override that
    // and spend the whole UTXO set, or the recipient silently receives less than the balance.
    mockFetchTxs.mockResolvedValue(
      paged([
        makeTx({ hash: "a", outputs: [output("10000000")] }),
        makeTx({ hash: "b", outputs: [output("5000000")] }),
        makeTx({ hash: "c", outputs: [output("7000000")] }),
      ]),
    );

    const tx = await buildUnsignedTransaction(
      config,
      "cardano",
      sendIntent({ useAllAmount: true }),
    );

    expect(tx.getInputs()).toHaveLength(3); // every UTXO consumed
    const recipientOut = tx.getOutputs()[0];
    // recipient receives the full 22 ADA balance minus the fee
    expect(recipientOut.amount.toFixed()).toBe(
      new BigNumber(22_000_000).minus(tx.getFee()).toFixed(),
    );
  });

  it("spends a failed tx's collateral return at the index the explorer gives", async () => {
    mockFetchTxs.mockResolvedValue(
      paged([
        makeTx({ hash: "a", outputs: [output("10000000")] }),
        makeTx({ hash: "failed", status: false, outputs: [{ ...output("5000000"), index: 2 }] }),
      ]),
    );

    const tx = await buildUnsignedTransaction(
      config,
      "cardano",
      sendIntent({ useAllAmount: true }),
    );

    expect(tx.getInputs().map(i => `${i.txId}#${i.index}`)).toEqual(
      expect.arrayContaining(["a#0", "failed#2"]),
    );
  });

  it("never spends a failed tx's output whose index the explorer omits", async () => {
    mockFetchTxs.mockResolvedValue(
      paged([
        makeTx({ hash: "a", outputs: [output("10000000")] }),
        makeTx({ hash: "failed", status: false, outputs: [output("5000000")] }),
      ]),
    );

    const tx = await buildUnsignedTransaction(
      config,
      "cardano",
      sendIntent({ useAllAmount: true }),
    );

    expect(tx.getInputs().map(i => `${i.txId}#${i.index}`)).toEqual(["a#0"]);
  });

  it("keeps the sender's tokens on a send-all instead of transferring them to the recipient", async () => {
    mockFetchTxs.mockResolvedValue(
      paged([
        makeTx({
          hash: "a",
          outputs: [output("10000000", [{ policyId: POLICY_ID, assetName: "abcd", value: "100" }])],
        }),
      ]),
    );

    const tx = await buildUnsignedTransaction(
      config,
      "cardano",
      sendIntent({ useAllAmount: true }),
    );

    const tokenOutputs = tx.getOutputs().filter(o => o.tokens.length > 0);
    expect(tokenOutputs).toHaveLength(1);
    // The token stays with the sender; the recipient only receives ADA.
    expect((tokenOutputs[0].address as TyphonTypes.ShelleyAddress).getBech32()).toBe(SENDER);
    const recipientOutput = tx
      .getOutputs()
      .find(o => (o.address as TyphonTypes.ShelleyAddress).getBech32() === RECIPIENT);
    expect(recipientOutput?.tokens).toEqual([]);
  });

  it("send-all charges a realistic fee, not the whole balance (LIVE-33176)", async () => {
    // A ~1.5 ADA balance is above the dust floor but inside the range where Typhon's change path
    // would fold the leftover into the fee. The recipient must still receive balance − a real fee.
    mockFetchTxs.mockResolvedValue(paged([makeTx({ hash: "a", outputs: [output("1500000")] })]));

    const tx = await buildUnsignedTransaction(
      config,
      "cardano",
      sendIntent({ useAllAmount: true }),
    );

    expect(tx.getFee().lt(1e6)).toBe(true);
    expect(tx.getOutputs()).toHaveLength(1);
    expect(tx.getOutputs()[0].amount.plus(tx.getFee()).toFixed()).toBe((1_500_000).toString());
  });

  it("rejects a send-all below the dust threshold instead of folding the balance into the fee", async () => {
    // ~1 ADA: after fees the leftover is below the Babbage min-UTXO floor, so no valid output can
    // be made. Surface a clear error rather than the dust-guard's ~10× inflated fee (LIVE-33176).
    mockFetchTxs.mockResolvedValue(paged([makeTx({ hash: "a", outputs: [output("1000000")] })]));

    await expect(
      buildUnsignedTransaction(config, "cardano", sendIntent({ useAllAmount: true })),
    ).rejects.toBeInstanceOf(CardanoMinAmountError);
  });

  it("rejects a non-positive amount", async () => {
    await expect(
      buildUnsignedTransaction(config, "cardano", sendIntent({ amount: 0n })),
    ).rejects.toThrow("Transaction amount must be positive");
  });

  it("rejects an amount below the per-output min-ADA floor", async () => {
    await expect(
      buildUnsignedTransaction(config, "cardano", sendIntent({ amount: 1n })),
    ).rejects.toBeInstanceOf(CardanoMinAmountError);
  });

  it("rejects a sender address with no payment credential without hitting the network", async () => {
    await expect(
      buildUnsignedTransaction(config, "cardano", sendIntent({ sender: "not-an-address" })),
    ).rejects.toThrow("Unsupported sender address");
    expect(mockFetchTxs).not.toHaveBeenCalled();
  });

  it("rejects when the sender has no spendable UTXOs", async () => {
    mockFetchTxs.mockResolvedValue(paged([]));

    await expect(buildUnsignedTransaction(config, "cardano", sendIntent())).rejects.toThrow(
      "No spendable UTXOs for sender address",
    );
  });
});

describe("buildUnsignedTransaction — token", () => {
  it("builds a multiasset output carrying the requested token to the recipient", async () => {
    mockFetchTxs.mockResolvedValue(
      paged([
        makeTx({
          hash: "a",
          outputs: [output("10000000", [{ policyId: POLICY_ID, assetName: "abcd", value: "100" }])],
        }),
      ]),
    );

    const tx = await buildUnsignedTransaction(
      config,
      "cardano",
      // Canonical Cardano asset id: policyId (56 hex) concatenated with the asset name, no
      // separator — the same identifier getBalance/listOperations emit.
      sendIntent({ amount: 100n, asset: { type: "token", assetReference: `${POLICY_ID}abcd` } }),
    );

    const recipientOutput = tx.getOutputs()[0];
    expect(recipientOutput.tokens).toEqual([
      { policyId: POLICY_ID, assetName: "abcd", amount: new BigNumber(100) },
    ]);
  });

  it("sends the full held token balance on useAllAmount (summed across UTXOs)", async () => {
    mockFetchTxs.mockResolvedValue(
      paged([
        makeTx({
          hash: "a",
          outputs: [output("10000000", [{ policyId: POLICY_ID, assetName: "abcd", value: "70" }])],
        }),
        makeTx({
          hash: "b",
          outputs: [output("10000000", [{ policyId: POLICY_ID, assetName: "abcd", value: "30" }])],
        }),
      ]),
    );

    const tx = await buildUnsignedTransaction(
      config,
      "cardano",
      sendIntent({
        useAllAmount: true,
        amount: 0n,
        asset: { type: "token", assetReference: `${POLICY_ID}abcd` },
      }),
    );

    const recipientOutput = tx.getOutputs()[0];
    expect(recipientOutput.tokens).toEqual([
      { policyId: POLICY_ID, assetName: "abcd", amount: new BigNumber(100) }, // 70 + 30
    ]);
  });

  it("rejects a token send-all when the sender holds none of that token", async () => {
    mockFetchTxs.mockResolvedValue(paged([makeTx({ hash: "a", outputs: [output("10000000")] })]));

    await expect(
      buildUnsignedTransaction(
        config,
        "cardano",
        sendIntent({
          useAllAmount: true,
          amount: 0n,
          asset: { type: "token", assetReference: `${POLICY_ID}abcd` },
        }),
      ),
    ).rejects.toThrow("Sender holds none of the requested token");
  });

  it("accepts a reference with an empty asset name (policy id only)", async () => {
    mockFetchTxs.mockResolvedValue(
      paged([
        makeTx({
          hash: "a",
          outputs: [output("10000000", [{ policyId: POLICY_ID, assetName: "", value: "100" }])],
        }),
      ]),
    );

    const tx = await buildUnsignedTransaction(
      config,
      "cardano",
      sendIntent({ amount: 100n, asset: { type: "token", assetReference: POLICY_ID } }),
    );

    expect(tx.getOutputs()[0].tokens).toEqual([
      { policyId: POLICY_ID, assetName: "", amount: new BigNumber(100) },
    ]);
  });

  it.each([
    // A token transfer is identified by the presence of an assetReference (Cardano native tokens have
    // tokenType "native", so asset.type alone can't distinguish them from ADA); a referenceless asset
    // is treated as a native send, so only present-but-malformed references reach this validation.
    ["too short to hold a policy id", { type: "token", assetReference: "abcd" }],
    ["non-hex policy id", { type: "token", assetReference: `${"z".repeat(56)}abcd` }],
    ["non-hex asset name", { type: "token", assetReference: `${POLICY_ID}zz` }],
    ["odd-length asset name", { type: "token", assetReference: `${POLICY_ID}abc` }],
    [
      "asset name over 32 bytes",
      { type: "token", assetReference: `${POLICY_ID}${"a".repeat(66)}` },
    ],
  ])("rejects an invalid token asset reference (%s)", async (_label, asset) => {
    await expect(
      buildUnsignedTransaction(config, "cardano", sendIntent({ amount: 100n, asset })),
    ).rejects.toThrow("Invalid token asset reference");
  });
});

describe("buildUnsignedTransaction — staking", () => {
  it("registers and delegates when the stake key is not yet registered", async () => {
    const tx = await buildUnsignedTransaction(config, "cardano", stakeIntent());

    const certs = tx.getCertificates();
    expect(certs.map(c => c.type)).toEqual([
      TyphonTypes.CertificateType.STAKE_KEY_REGISTRATION,
      TyphonTypes.CertificateType.STAKE_DELEGATION,
    ]);
  });

  it("only delegates when the stake key is already registered", async () => {
    mockGetDelegation.mockResolvedValue(registeredDelegation());

    const tx = await buildUnsignedTransaction(config, "cardano", stakeIntent());

    expect(tx.getCertificates().map(c => c.type)).toEqual([
      TyphonTypes.CertificateType.STAKE_DELEGATION,
    ]);
  });

  it("de-registers the stake key on undelegate", async () => {
    mockGetDelegation.mockResolvedValue(registeredDelegation());

    const tx = await buildUnsignedTransaction(
      config,
      "cardano",
      stakeIntent({ type: "undelegate", mode: "undelegate" }),
    );

    expect(tx.getCertificates().map(c => c.type)).toEqual([
      TyphonTypes.CertificateType.STAKE_KEY_DE_REGISTRATION,
    ]);
  });

  it("rejects undelegate when the stake key is not registered", async () => {
    await expect(
      buildUnsignedTransaction(
        config,
        "cardano",
        stakeIntent({ type: "undelegate", mode: "undelegate" }),
      ),
    ).rejects.toThrow("Stake key is not registered");
  });

  it("rejects an unsupported staking mode", async () => {
    await expect(
      buildUnsignedTransaction(
        config,
        "cardano",
        stakeIntent({ type: "redelegate", mode: "redelegate" } as never),
      ),
    ).rejects.toThrow("Unsupported staking mode");
  });

  it("rejects delegation without a pool id", async () => {
    await expect(
      buildUnsignedTransaction(config, "cardano", stakeIntent({ valAddress: "" })),
    ).rejects.toThrow("Missing pool id for delegation");
  });
});

describe("buildUnsignedTransaction — no withdrawal or certificate on a send (swap-safe)", () => {
  // The Conway ConwayWdrlNotDelegatedToDRep rule only constrains a tx that withdraws, and the
  // firmware swap policy denies any certificate or withdrawal on a swap.
  it("should not sweep rewards on a send even when delegated to a dRep", async () => {
    mockGetDelegation.mockResolvedValue(
      registeredDelegation({ dRepHex: "drep1abc", rewards: new BigNumber("1500000") }),
    );

    const tx = await buildUnsignedTransaction(config, "cardano", sendIntent());

    expect(tx.getWithdrawals()).toHaveLength(0);
    expect(tx.getCertificates()).toHaveLength(0);
  });

  it("should not add an abstain vote on a send when rewards exist but no dRep is set", async () => {
    mockGetDelegation.mockResolvedValue(
      registeredDelegation({ dRepHex: undefined, rewards: new BigNumber("1500000") }),
    );

    const tx = await buildUnsignedTransaction(config, "cardano", sendIntent());

    expect(tx.getWithdrawals()).toHaveLength(0);
    expect(tx.getCertificates()).toHaveLength(0);
  });

  it("should not look up the DRep status on a send", async () => {
    mockGetDelegation.mockResolvedValue(
      registeredDelegation({ dRepHex: DREP_HEX, rewards: new BigNumber("1500000") }),
    );

    await buildUnsignedTransaction(config, "cardano", sendIntent());

    expect(mockFetchDReps).not.toHaveBeenCalled();
  });
});

describe("buildUnsignedTransaction — staking with rewards", () => {
  const REWARDS = new BigNumber("1500000");
  const undelegateIntent = () => stakeIntent({ type: "undelegate", mode: "undelegate" });

  const voteTx = (timestamp: string, dRepHex = DREP_HEX, status = true) =>
    makeTx({
      hash: `vote-${timestamp}-${dRepHex}`,
      timestamp,
      status,
      certificate: {
        stakeRegistrations: [],
        stakeDeRegistrations: [],
        stakeDelegations: [],
        voteDelegations: [{ index: 0, stakeHex: REWARD_ADDRESS_HEX, dRepHex }],
      },
    });

  const dRepList = (retired: boolean) => ({
    count: 1,
    pageNo: 1,
    limit: 50,
    dRepList: [
      {
        hex: DREP_HEX,
        deposit: "500000000",
        eActive: 0,
        active: null,
        retired: retired ? AFTER_REGISTRATION : null,
        registered: REGISTERED_AT,
        meta: null,
      },
    ],
  });

  type Scenario = {
    dRepHex?: string;
    history?: APITransaction[];
    retired?: boolean;
    lookupFails?: boolean;
  };

  function arrange({ dRepHex, history = [], retired = false, lookupFails }: Scenario) {
    mockGetDelegation.mockResolvedValue(registeredDelegation({ dRepHex, rewards: REWARDS }));
    mockFetchTxs.mockResolvedValue(
      paged([makeTx({ hash: "a", outputs: [output("10000000")] }), ...history]),
    );
    if (lookupFails) mockFetchDReps.mockRejectedValue(new Error("down"));
    else mockFetchDReps.mockResolvedValue(dRepList(retired));
  }

  const effective: Array<[string, Scenario]> = [
    ["Always Abstain", { dRepHex: "2" }],
    ["Always No Confidence", { dRepHex: "3" }],
    [
      "an active DRep with a later vote",
      { dRepHex: DREP_HEX, history: [voteTx(AFTER_REGISTRATION)] },
    ],
    ["a vote cast as the DRep registered", { dRepHex: DREP_HEX, history: [voteTx(REGISTERED_AT)] }],
    [
      "older votes before and after the eligible one",
      {
        dRepHex: DREP_HEX,
        history: [
          voteTx(BEFORE_REGISTRATION),
          voteTx(AFTER_REGISTRATION),
          voteTx("2026-05-01T00:00:00.000Z"),
        ],
      },
    ],
    [
      "equal timestamps, the current DRep first",
      {
        dRepHex: DREP_HEX,
        history: [voteTx(AFTER_REGISTRATION), voteTx(AFTER_REGISTRATION, OTHER_DREP_HEX)],
      },
    ],
    [
      "equal timestamps, the current DRep last",
      {
        dRepHex: DREP_HEX,
        history: [voteTx(AFTER_REGISTRATION, OTHER_DREP_HEX), voteTx(AFTER_REGISTRATION)],
      },
    ],
  ];
  const notEffective: Array<[string, Scenario]> = [
    ["no DRep", {}],
    ["a retired DRep", { dRepHex: DREP_HEX, retired: true, history: [voteTx(AFTER_REGISTRATION)] }],
  ];
  const unknown: Array<[string, Scenario]> = [
    ["a DRep with no known vote", { dRepHex: DREP_HEX }],
    [
      "a failed DRep lookup",
      { dRepHex: DREP_HEX, lookupFails: true, history: [voteTx(AFTER_REGISTRATION)] },
    ],
    [
      "a vote older than the DRep's registration",
      { dRepHex: DREP_HEX, history: [voteTx(BEFORE_REGISTRATION)] },
    ],
    [
      "a failed vote transaction",
      { dRepHex: DREP_HEX, history: [voteTx(AFTER_REGISTRATION, DREP_HEX, false)] },
    ],
  ];

  it.each(effective)(
    "withdraws the rewards on delegate and undelegate with %s",
    async (_name, scenario) => {
      arrange(scenario);

      const delegateTx = await buildUnsignedTransaction(config, "cardano", stakeIntent());
      const undelegateTx = await buildUnsignedTransaction(config, "cardano", undelegateIntent());

      expect(delegateTx.getWithdrawals().map(w => w.amount)).toEqual([REWARDS]);
      expect(delegateTx.getCertificates().map(c => c.type)).toEqual([
        TyphonTypes.CertificateType.STAKE_DELEGATION,
      ]);
      expect(undelegateTx.getWithdrawals().map(w => w.amount)).toEqual([REWARDS]);
      expect(undelegateTx.getCertificates().map(c => c.type)).toEqual([
        TyphonTypes.CertificateType.STAKE_KEY_DE_REGISTRATION,
      ]);
    },
  );

  it.each([...notEffective, ...unknown])(
    "keeps the rewards on delegate, without a vote certificate, with %s",
    async (_name, scenario) => {
      arrange(scenario);

      const tx = await buildUnsignedTransaction(config, "cardano", stakeIntent());

      expect(tx.getWithdrawals()).toHaveLength(0);
      expect(tx.getCertificates().map(c => c.type)).toEqual([
        TyphonTypes.CertificateType.STAKE_DELEGATION,
      ]);
    },
  );

  it.each(notEffective)(
    "requires a vote delegation to undelegate with %s",
    async (_name, scenario) => {
      arrange(scenario);

      await expect(
        buildUnsignedTransaction(config, "cardano", undelegateIntent()),
      ).rejects.toBeInstanceOf(CardanoVoteDelegationRequired);
    },
  );

  it.each(unknown)("withdraws the rewards on undelegate with %s", async (_name, scenario) => {
    arrange(scenario);

    const tx = await buildUnsignedTransaction(config, "cardano", undelegateIntent());

    expect(tx.getWithdrawals().map(w => w.amount)).toEqual([REWARDS]);
    expect(tx.getCertificates().map(c => c.type)).toEqual([
      TyphonTypes.CertificateType.STAKE_KEY_DE_REGISTRATION,
    ]);
  });

  it("reports an unregistered stake key before the missing vote delegation", async () => {
    mockGetDelegation.mockResolvedValue(registeredDelegation({ status: false, rewards: REWARDS }));

    await expect(buildUnsignedTransaction(config, "cardano", undelegateIntent())).rejects.toThrow(
      "Stake key is not registered",
    );
  });

  it.each([
    ["delegate", stakeIntent(), TyphonTypes.CertificateType.STAKE_DELEGATION],
    ["undelegate", undelegateIntent(), TyphonTypes.CertificateType.STAKE_KEY_DE_REGISTRATION],
  ])("adds nothing to %s without rewards", async (_mode, intent, certificateType) => {
    mockGetDelegation.mockResolvedValue(registeredDelegation({ dRepHex: DREP_HEX }));

    const tx = await buildUnsignedTransaction(config, "cardano", intent);

    expect(tx.getWithdrawals()).toHaveLength(0);
    expect(tx.getCertificates().map(c => c.type)).toEqual([certificateType]);
    expect(mockFetchDReps).not.toHaveBeenCalled();
  });
});

describe("buildUnsignedTransaction — custom fees", () => {
  it("overrides the estimated fee and absorbs the difference into the change output", async () => {
    const estimated = await buildUnsignedTransaction(config, "cardano", sendIntent());
    const estimatedChange = estimated.getOutputs()[1].amount;
    const customFee = estimated.getFee().plus(50_000);

    const tx = await buildUnsignedTransaction(config, "cardano", sendIntent(), {
      value: BigInt(customFee.toFixed()),
    });

    expect(tx.getFee()).toEqual(customFee);
    // The extra 50,000 lovelace of fee comes straight out of the change output.
    expect(tx.getOutputs()[1].amount).toEqual(estimatedChange.minus(50_000));
  });

  it("rejects a custom fee below the protocol minimum (Typhon's estimate)", async () => {
    await expect(
      buildUnsignedTransaction(config, "cardano", sendIntent(), { value: 1n }),
    ).rejects.toThrow("Custom fee is below the minimum required fee");
  });

  it("rejects a custom fee that would push the change below the min-UTXO amount", async () => {
    await expect(
      buildUnsignedTransaction(config, "cardano", sendIntent(), { value: 9_999_000_000n }),
    ).rejects.toThrow("Custom fee too high");
  });
});
