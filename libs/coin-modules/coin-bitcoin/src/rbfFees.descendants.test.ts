import BigNumber from "bignumber.js";
import { networks } from "bitcoinjs-lib";
import type { Account as WalletAccount } from "@ledgerhq/wallet-btc/account";
import type { TX } from "@ledgerhq/wallet-btc/storage/types";
import { TEST_CONFIG } from "./__tests__/fixtures/coinConfig";
import {
  getMinReplacementFeeSat,
  getOriginalTxFeeContext,
  getReplacementFeeRequirement,
} from "./rbfFees";

const SPEED_UP_TX_ID = "0972e36c0268511d2e96d07fe41576638696d1a2b67475732cffd53cff42bb92";
const FUNDING_TX_ID = "989fd094942884c9c88b1ec85fd4be76c10cad15bf55973ec98220a104a38965";
const SPEED_UP_TX_HEX =
  "020000000001016589a304a12082c93e9755bf15ad0cc176bed45fc81e8bc8c984289494d09f98000000000000000000022d72750000000000160014cb295617ce40460fe9e9d2bda59b1e1333c8cc6df96f750000000000160014cb26ad1fb57efd146fe51574e1e329f2b801b06002483045022100fd334ac51a014f3edc0ff532d566de511109890eb231c5d9da99dd8d6160bfd40220219dce2a739122a482b19c1954f6bbadeee6e0646c1d6285625f253f138ef302012103a7b4675ac4f1513b8b77a03f6b4829350286188eb7c51a6136dc7b4364b0c65d00000000";
const FUNDING_TX_HEX =
  "020000000001013335db1358a4f15c669478ac01928b252b0d47f358d9ea1c635268a3f6a65c6e000000000000000000015ae4ea0000000000160014cb355b172716bf62f044c35349d7b8f4925d144c02483045022100a94ccd9cb004bd22563b9c2874d297103696878a3e7465e9074edbf9f239ad9d0220221206e510db4e483d23ac7018d12c56ca8b30641d74b351ef2bf7996c70bd8a012103a7b4675ac4f1513b8b77a03f6b4829350286188eb7c51a6136dc7b4364b0c65d00000000";

const hexById: Record<string, string> = {
  [SPEED_UP_TX_ID]: SPEED_UP_TX_HEX,
  [FUNDING_TX_ID]: FUNDING_TX_HEX,
};

const unconfirmedChild = (fees: number): TX => ({
  id: "child-spending-the-change",
  account: 1,
  index: 0,
  address: "tb1qevn268a40m73gml9z46wrcef72uqrvrqk4h4hs",
  received_at: "2026-12-07T12:20:00Z",
  block: null,
  inputs: [
    {
      value: "7696377",
      address: "tb1qevn268a40m73gml9z46wrcef72uqrvrqk4h4hs",
      output_hash: SPEED_UP_TX_ID,
      output_index: 1,
      sequence: 0,
    },
  ],
  outputs: [],
  fees,
});

const RECIPIENT_ADDRESS = "tb1qev54v97wgprql60f6276txc7zveu3nrdp7w6ey";
const CHANGE_ADDRESS = "tb1qevn268a40m73gml9z46wrcef72uqrvrqk4h4hs";

const storedSpeedUp: TX = {
  id: SPEED_UP_TX_ID,
  account: 0,
  index: 0,
  address: CHANGE_ADDRESS,
  received_at: "2026-12-07T12:00:00Z",
  block: null,
  inputs: [{ value: "15393882", output_hash: FUNDING_TX_ID, output_index: 0, sequence: 0 }],
  outputs: [
    {
      value: "7696941",
      address: RECIPIENT_ADDRESS,
      output_hash: SPEED_UP_TX_ID,
      output_index: 0,
      block_height: null,
      rbf: true,
    },
    {
      value: "7696377",
      address: CHANGE_ADDRESS,
      output_hash: SPEED_UP_TX_ID,
      output_index: 1,
      block_height: null,
      rbf: true,
    },
  ],
  fees: 564,
};

const recipientSpendingItsOutput: TX = {
  id: "recipient-spends-its-output",
  account: 0,
  index: 0,
  address: RECIPIENT_ADDRESS,
  received_at: "2026-12-07T12:30:00Z",
  block: null,
  inputs: [{ value: "7696941", output_hash: SPEED_UP_TX_ID, output_index: 0, sequence: 0 }],
  outputs: [],
  fees: 209,
};

const pending = (id: string, spends: Array<[string, number]>, fees: number): TX => ({
  ...unconfirmedChild(fees),
  id,
  inputs: spends.map(([hash, index]) => ({
    value: "1000",
    output_hash: hash,
    output_index: index,
    sequence: 0,
  })),
});

const endlessChainOfPendings = ({ address }: { address: string }): Promise<TX[]> => {
  const depth = Number(address.split("-")[1] ?? 0);
  const parentId = depth === 0 ? SPEED_UP_TX_ID : `chained-${depth}`;
  const tx: TX = {
    ...recipientSpendingItsOutput,
    id: `chained-${depth + 1}`,
    inputs: [{ value: "1000", output_hash: parentId, output_index: 0, sequence: 0 }],
    outputs: [
      {
        value: "900",
        address: `chain-${depth + 1}`,
        output_hash: `chained-${depth + 1}`,
        output_index: 0,
        block_height: null,
        rbf: true,
      },
    ],
    fees: 100,
  };
  return Promise.resolve([tx]);
};

const walletAccountWith = (
  storedTxs: TX[],
  pendingsByAddress: Record<string, TX[]> = {},
  getPendings = jest.fn(({ address }: { address: string }) =>
    Promise.resolve(pendingsByAddress[address] ?? []),
  ),
) =>
  ({
    xpub: {
      explorer: { getTxHex: (txId: string) => Promise.resolve(hexById[txId]), getPendings },
      storage: { getTxs: () => storedTxs },
      crypto: { network: networks.testnet },
    },
  }) as unknown as WalletAccount;

const minFeeOverEndlessChain = (storedTxs: TX[]) =>
  getMinReplacementFeeSat(
    TEST_CONFIG,
    walletAccountWith(storedTxs, {}, jest.fn(endlessChainOfPendings)),
    SPEED_UP_TX_ID,
  );

describe("getMinReplacementFeeSat on a testnet speed-up whose change is already spent", () => {
  it("requires the speed-up fee plus the incremental relay fee when nothing spends its outputs", async () => {
    const minFee = await getMinReplacementFeeSat(
      TEST_CONFIG,
      walletAccountWith([]),
      SPEED_UP_TX_ID,
    );

    expect(minFee).toEqual(new BigNumber(564 + 141));
  });

  it("also requires the fee of the unconfirmed child the replacement evicts", async () => {
    const minFee = await getMinReplacementFeeSat(
      TEST_CONFIG,
      walletAccountWith([], { [CHANGE_ADDRESS]: [unconfirmedChild(141)] }),
      SPEED_UP_TX_ID,
    );

    expect(minFee).toEqual(new BigNumber(564 + 141 + 141));
  });

  it("rejects the 736-sat cancel the node refused", async () => {
    const minFee = await getMinReplacementFeeSat(
      TEST_CONFIG,
      walletAccountWith([], { [CHANGE_ADDRESS]: [unconfirmedChild(141)] }),
      SPEED_UP_TX_ID,
    );

    expect(minFee.gt(736)).toBe(true);
  });

  it("also requires the fee of a pending transaction the recipient made with its output", async () => {
    const minFee = await getMinReplacementFeeSat(
      TEST_CONFIG,
      walletAccountWith([storedSpeedUp], { [RECIPIENT_ADDRESS]: [recipientSpendingItsOutput] }),
      SPEED_UP_TX_ID,
    );

    expect(minFee).toEqual(new BigNumber(564 + 209 + 141));
  });

  it("finds the recipient's pending transaction before the speed-up reaches the storage", async () => {
    const minFee = await getMinReplacementFeeSat(
      TEST_CONFIG,
      walletAccountWith([], { [RECIPIENT_ADDRESS]: [recipientSpendingItsOutput] }),
      SPEED_UP_TX_ID,
    );

    expect(minFee).toEqual(new BigNumber(564 + 209 + 141));
  });

  it("looks the descendants up once for concurrent fee checks of the same transaction", async () => {
    const walletAccount = walletAccountWith([], {
      [RECIPIENT_ADDRESS]: [recipientSpendingItsOutput],
    });
    const { getPendings } = walletAccount.xpub.explorer as unknown as { getPendings: jest.Mock };
    const singleLookup = walletAccountWith([], {
      [RECIPIENT_ADDRESS]: [recipientSpendingItsOutput],
    });
    await getMinReplacementFeeSat(TEST_CONFIG, singleLookup, SPEED_UP_TX_ID);
    const { getPendings: singleLookupCalls } = singleLookup.xpub.explorer as unknown as {
      getPendings: jest.Mock;
    };

    const fees = await Promise.all([
      getMinReplacementFeeSat(TEST_CONFIG, walletAccount, SPEED_UP_TX_ID),
      getMinReplacementFeeSat(TEST_CONFIG, walletAccount, SPEED_UP_TX_ID),
    ]);

    expect(fees).toEqual([new BigNumber(564 + 209 + 141), new BigNumber(564 + 209 + 141)]);
    expect(getPendings).toHaveBeenCalledTimes(singleLookupCalls.mock.calls.length);
  });

  it("reuses a recent lookup for back-to-back fee previews of the same transaction", async () => {
    const pendingsByAddress: Record<string, TX[]> = {};
    const walletAccount = walletAccountWith([], pendingsByAddress);
    const { getPendings } = walletAccount.xpub.explorer as unknown as { getPendings: jest.Mock };

    await getMinReplacementFeeSat(TEST_CONFIG, walletAccount, SPEED_UP_TX_ID);
    const callsForOneLookup = getPendings.mock.calls.length;
    pendingsByAddress[RECIPIENT_ADDRESS] = [recipientSpendingItsOutput];
    const secondPreviewFee = await getMinReplacementFeeSat(
      TEST_CONFIG,
      walletAccount,
      SPEED_UP_TX_ID,
    );

    expect(callsForOneLookup).toBeGreaterThan(0);
    expect(getPendings).toHaveBeenCalledTimes(callsForOneLookup);
    expect(secondPreviewFee).toEqual(new BigNumber(564 + 141));
  });

  it("sees a child broadcast between the preview and the signing build", async () => {
    const pendingsByAddress: Record<string, TX[]> = {};
    const walletAccount = walletAccountWith([], pendingsByAddress);

    const previewFee = await getMinReplacementFeeSat(TEST_CONFIG, walletAccount, SPEED_UP_TX_ID);
    pendingsByAddress[RECIPIENT_ADDRESS] = [recipientSpendingItsOutput];
    const { minFeeSat: signingFee } = await getReplacementFeeRequirement(
      TEST_CONFIG,
      walletAccount,
      SPEED_UP_TX_ID,
      { freshDescendants: true },
    );
    const laterPreviewFee = await getMinReplacementFeeSat(
      TEST_CONFIG,
      walletAccount,
      SPEED_UP_TX_ID,
    );

    expect(previewFee).toEqual(new BigNumber(564 + 141));
    expect(signingFee).toEqual(new BigNumber(564 + 209 + 141));
    expect(laterPreviewFee).toEqual(signingFee);
  });

  it("keeps the recipient's child a preview found when the signing lookup fails for its address", async () => {
    let recipientLookupFails = false;
    const getPendings = jest.fn(({ address }: { address: string }) => {
      if (address !== RECIPIENT_ADDRESS) return Promise.resolve([]);
      return recipientLookupFails
        ? Promise.reject(new Error("explorer 503"))
        : Promise.resolve([recipientSpendingItsOutput]);
    });
    const walletAccount = walletAccountWith([storedSpeedUp], {}, getPendings);

    const previewFee = await getMinReplacementFeeSat(TEST_CONFIG, walletAccount, SPEED_UP_TX_ID);
    recipientLookupFails = true;
    const { minFeeSat: signingFee } = await getReplacementFeeRequirement(
      TEST_CONFIG,
      walletAccount,
      SPEED_UP_TX_ID,
      { freshDescendants: true },
    );

    expect(previewFee).toEqual(new BigNumber(564 + 209 + 141));
    expect(signingFee).toEqual(previewFee);
  });

  it("counts a grandchild the explorer lists before its parent on a reused address", async () => {
    const grandchild: TX = {
      ...recipientSpendingItsOutput,
      id: "grandchild",
      inputs: [
        {
          value: "7696000",
          output_hash: recipientSpendingItsOutput.id,
          output_index: 0,
          sequence: 0,
        },
      ],
      fees: 300,
    };
    const minFee = await getMinReplacementFeeSat(
      TEST_CONFIG,
      walletAccountWith([], { [RECIPIENT_ADDRESS]: [grandchild, recipientSpendingItsOutput] }),
      SPEED_UP_TX_ID,
    );

    expect(minFee).toEqual(new BigNumber(564 + 209 + 300 + 141));
  });

  it("adds the fees the explorer sends as strings instead of concatenating them", async () => {
    const grandchild: TX = {
      ...recipientSpendingItsOutput,
      id: "grandchild",
      inputs: [
        {
          value: "7696000",
          output_hash: recipientSpendingItsOutput.id,
          output_index: 0,
          sequence: 0,
        },
      ],
      fees: "300" as unknown as number,
    };
    const childWithStringFee: TX = {
      ...recipientSpendingItsOutput,
      fees: "209" as unknown as number,
    };
    const minFee = await getMinReplacementFeeSat(
      TEST_CONFIG,
      walletAccountWith([], { [RECIPIENT_ADDRESS]: [childWithStringFee, grandchild] }),
      SPEED_UP_TX_ID,
    );

    expect(minFee).toEqual(new BigNumber(564 + 209 + 300 + 141));
  });

  it("counts a child once when both the storage and the explorer report it", async () => {
    const child = unconfirmedChild(141);
    const minFee = await getMinReplacementFeeSat(
      TEST_CONFIG,
      walletAccountWith([storedSpeedUp, child], { [CHANGE_ADDRESS]: [child] }),
      SPEED_UP_TX_ID,
    );

    expect(minFee).toEqual(new BigNumber(564 + 141 + 141));
  });

  it("falls back to the stored children when the explorer cannot list pending transactions", async () => {
    const getPendings = jest.fn<Promise<TX[]>, [{ address: string }]>(() =>
      Promise.reject(new Error("explorer down")),
    );
    const minFee = await getMinReplacementFeeSat(
      TEST_CONFIG,
      walletAccountWith([storedSpeedUp, unconfirmedChild(141)], {}, getPendings),
      SPEED_UP_TX_ID,
    );

    expect(getPendings).toHaveBeenCalled();
    expect(minFee).toEqual(new BigNumber(564 + 141 + 141));
  });

  it("keeps the stored children when the explorer sends a full page of pending transactions", async () => {
    const getPendings = jest.fn((_: { address: string }) => Promise.resolve([storedSpeedUp]));
    const walletAccount = walletAccountWith(
      [storedSpeedUp, unconfirmedChild(141)],
      {},
      getPendings,
    );
    Object.assign(walletAccount.xpub.explorer, { batchSize: 1 });

    const minFee = await getMinReplacementFeeSat(TEST_CONFIG, walletAccount, SPEED_UP_TX_ID);

    expect(minFee).toEqual(new BigNumber(564 + 141 + 141));
  });

  it("ignores a stored child the explorer no longer lists as pending", async () => {
    const minFee = await getMinReplacementFeeSat(
      TEST_CONFIG,
      walletAccountWith([storedSpeedUp, unconfirmedChild(5000)]),
      SPEED_UP_TX_ID,
    );

    expect(minFee).toEqual(new BigNumber(564 + 141));
  });

  it("keeps the stored children when the explorer fails for one of the addresses", async () => {
    const getPendings = jest.fn(({ address }: { address: string }) =>
      address === CHANGE_ADDRESS
        ? Promise.reject(new Error("explorer timeout"))
        : Promise.resolve([recipientSpendingItsOutput]),
    );
    const minFee = await getMinReplacementFeeSat(
      TEST_CONFIG,
      walletAccountWith([storedSpeedUp, unconfirmedChild(141)], {}, getPendings),
      SPEED_UP_TX_ID,
    );

    expect(minFee).toEqual(new BigNumber(564 + 209 + 141 + 141));
  });

  it("stops looking up addresses after a bounded number of explorer calls", async () => {
    const endlessChain = jest.fn(endlessChainOfPendings);

    await getMinReplacementFeeSat(
      TEST_CONFIG,
      walletAccountWith([storedSpeedUp], {}, endlessChain),
      SPEED_UP_TX_ID,
    );

    expect(endlessChain.mock.calls.length).toBeLessThanOrEqual(20);
  });

  it("keeps the stored children when the lookup stops before the end of the descendants", async () => {
    const withoutStoredChild = await minFeeOverEndlessChain([storedSpeedUp]);
    const withStoredChild = await minFeeOverEndlessChain([storedSpeedUp, unconfirmedChild(141)]);

    expect(withStoredChild.minus(withoutStoredChild)).toEqual(new BigNumber(141));
  });

  it("counts only the higher fee of a child and the replacement of it the explorer still lists", async () => {
    const replacedChild = unconfirmedChild(141);
    const childReplacement: TX = { ...unconfirmedChild(250), id: "child-replacement" };
    const minFee = await getMinReplacementFeeSat(
      TEST_CONFIG,
      walletAccountWith([storedSpeedUp, replacedChild], { [CHANGE_ADDRESS]: [childReplacement] }),
      SPEED_UP_TX_ID,
    );

    expect(minFee).toEqual(new BigNumber(564 + 250 + 141));
  });

  it("drops the child of a replaced descendant so the live transactions it conflicts with count", async () => {
    const replacedChild = pending("replaced-child", [[SPEED_UP_TX_ID, 2]], 500);
    const evictedGrandchild = pending(
      "evicted-grandchild",
      [
        ["replaced-child", 0],
        [SPEED_UP_TX_ID, 0],
        [SPEED_UP_TX_ID, 1],
      ],
      2000,
    );
    const childReplacement = pending("child-replacement", [[SPEED_UP_TX_ID, 2]], 4000);
    const liveOnOutput0 = pending("live-on-output-0", [[SPEED_UP_TX_ID, 0]], 1500);
    const liveOnOutput1 = pending("live-on-output-1", [[SPEED_UP_TX_ID, 1]], 1500);
    const minFee = await getMinReplacementFeeSat(
      TEST_CONFIG,
      walletAccountWith([], {
        [CHANGE_ADDRESS]: [
          replacedChild,
          evictedGrandchild,
          childReplacement,
          liveOnOutput0,
          liveOnOutput1,
        ],
      }),
      SPEED_UP_TX_ID,
    );

    expect(minFee).toEqual(new BigNumber(564 + 4000 + 1500 + 1500 + 141));
  });

  it("counts no fee for a child whose fee and input values are both missing", async () => {
    const childWithoutValues: TX = {
      ...unconfirmedChild(0),
      fees: undefined as unknown as number,
      inputs: [{ ...unconfirmedChild(0).inputs[0], value: undefined as unknown as string }],
    };
    const minFee = await getMinReplacementFeeSat(
      TEST_CONFIG,
      walletAccountWith([storedSpeedUp, childWithoutValues]),
      SPEED_UP_TX_ID,
    );

    expect(minFee).toEqual(new BigNumber(564 + 141));
  });

  it("keeps looking up descendants past an output that has no address", async () => {
    const childWithOpReturn: TX = {
      ...recipientSpendingItsOutput,
      outputs: [
        {
          value: "0",
          address: undefined as unknown as string,
          output_hash: recipientSpendingItsOutput.id,
          output_index: 0,
          block_height: null,
          rbf: true,
        },
        {
          value: "7696000",
          address: "tb1-grandchild-funding",
          output_hash: recipientSpendingItsOutput.id,
          output_index: 1,
          block_height: null,
          rbf: true,
        },
      ],
    };
    const grandchild: TX = {
      ...recipientSpendingItsOutput,
      id: "grandchild",
      inputs: [
        { value: "7696000", output_hash: childWithOpReturn.id, output_index: 1, sequence: 0 },
      ],
      outputs: [],
      fees: 300,
    };
    const minFee = await getMinReplacementFeeSat(
      TEST_CONFIG,
      walletAccountWith([storedSpeedUp], {
        [RECIPIENT_ADDRESS]: [childWithOpReturn],
        "tb1-grandchild-funding": [grandchild],
      }),
      SPEED_UP_TX_ID,
    );

    expect(minFee).toEqual(new BigNumber(564 + 209 + 300 + 141));
  });
});

describe("getOriginalTxFeeContext without descendants", () => {
  it("reads the original fee rate without asking the explorer for pending spenders", async () => {
    const getPendings = jest.fn<Promise<TX[]>, [{ address: string }]>(() => Promise.resolve([]));
    const context = await getOriginalTxFeeContext(
      TEST_CONFIG,
      walletAccountWith([storedSpeedUp], {}, getPendings),
      SPEED_UP_TX_ID,
      { withDescendants: false },
    );

    expect(getPendings).not.toHaveBeenCalled();
    expect(context?.oldFeeSat).toEqual(new BigNumber(564));
    expect(context?.descendantsFeeSat).toEqual(new BigNumber(0));
  });
});
