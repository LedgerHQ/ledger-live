import type { ListOperationsOptions } from "@ledgerhq/coin-module-framework/api/types";
import type { OperationType } from "@ledgerhq/types-live";
import network from "@ledgerhq/live-network/network";
import { address as TyphonAddress, types as TyphonTypes } from "@stricahq/typhonjs";
import { APITransaction, HashType, TransactionCertificates } from "../api/api-types";
import { cardanoCoinConfig as config } from "../fixtures/config";
import { mapTxToAccountOperation } from "../synchronisation";
import { PaymentCredential } from "../types";
import { listOperations } from "./listOperations";

jest.mock("@ledgerhq/live-network/network");

const PAYMENT_HASH = "11".repeat(28);
const STAKE_HASH = "22".repeat(28);
const OTHER_PAYMENT_HASH = "33".repeat(28);
const FOREIGN_STAKE_HASH = "99".repeat(28);
const POOL_KEY_HASH = "44".repeat(28);
const DREP_HEX = "22008e918639050ec8b708e5d8ff5224595098a28f0fc6671c66e292ab";
const MAINNET = TyphonTypes.NetworkId.MAINNET;

const hashCredential = (hash: string) => ({
  type: TyphonTypes.HashType.ADDRESS,
  hash: Buffer.from(hash, "hex"),
});
const ADDRESS = new TyphonAddress.BaseAddress(
  MAINNET,
  hashCredential(PAYMENT_HASH),
  hashCredential(STAKE_HASH),
).getBech32();
const rewardHex = (stakeHash: string) => `e1${stakeHash}`;

const noCertificates: TransactionCertificates = {
  stakeRegistrations: [],
  stakeDeRegistrations: [],
  stakeDelegations: [],
};

const ownDelegation = {
  index: 1,
  poolKeyHash: POOL_KEY_HASH,
  stakeCredential: { type: HashType.ADDRESS, key: STAKE_HASH },
};
const foreignDelegation = {
  ...ownDelegation,
  stakeCredential: { type: HashType.ADDRESS, key: FOREIGN_STAKE_HASH },
};

type Scenario = [
  name: string,
  certificate: Partial<TransactionCertificates>,
  incoming: boolean,
  type: OperationType,
  overrides?: Partial<APITransaction>,
];

const scenarios: Scenario[] = [
  [
    "a vote delegation to a DRep",
    { voteDelegations: [{ index: 0, stakeHex: rewardHex(STAKE_HASH), dRepHex: DREP_HEX }] },
    false,
    "DELEGATE_VOTE",
  ],
  [
    "a vote delegation to Always Abstain",
    { voteDelegations: [{ index: 0, stakeHex: rewardHex(STAKE_HASH), dRepHex: "2" }] },
    false,
    "DELEGATE_VOTE",
  ],
  [
    "a vote delegation to Always No Confidence",
    { voteDelegations: [{ index: 0, stakeHex: rewardHex(STAKE_HASH), dRepHex: "3" }] },
    false,
    "DELEGATE_VOTE",
  ],
  [
    "a vote delegation with a stake key registration",
    {
      stakeRegsConway: [{ index: 0, stakeHex: rewardHex(STAKE_HASH), deposit: "2000000" }],
      voteDelegations: [{ index: 1, stakeHex: rewardHex(STAKE_HASH), dRepHex: DREP_HEX }],
    },
    false,
    "DELEGATE_VOTE",
  ],
  [
    "a pool delegation with the automatic Abstain",
    {
      stakeDelegations: [ownDelegation],
      voteDelegations: [{ index: 0, stakeHex: rewardHex(STAKE_HASH), dRepHex: "2" }],
    },
    false,
    "DELEGATE",
  ],
  [
    "a registration with a pool delegation and a vote delegation",
    {
      stakeRegsConway: [{ index: 0, stakeHex: rewardHex(STAKE_HASH), deposit: "2000000" }],
      stakeDelegations: [ownDelegation],
      voteDelegations: [{ index: 0, stakeHex: rewardHex(STAKE_HASH), dRepHex: DREP_HEX }],
    },
    false,
    "DELEGATE",
  ],
  [
    "a vote delegation to a DRep code the backend does not send today",
    { voteDelegations: [{ index: 0, stakeHex: rewardHex(STAKE_HASH), dRepHex: "zz" }] },
    false,
    "DELEGATE_VOTE",
  ],
  [
    "a pool delegation with a vote delegation to No Confidence",
    {
      stakeDelegations: [ownDelegation],
      voteDelegations: [{ index: 0, stakeHex: rewardHex(STAKE_HASH), dRepHex: "3" }],
    },
    false,
    "DELEGATE",
  ],
  [
    "a vote delegation in a transaction that credits the account",
    { voteDelegations: [{ index: 0, stakeHex: rewardHex(STAKE_HASH), dRepHex: DREP_HEX }] },
    true,
    "IN",
  ],
  [
    "a de-registration with a vote delegation",
    {
      stakeDeRegsConway: [{ index: 0, stakeHex: rewardHex(STAKE_HASH), deposit: "2000000" }],
      voteDelegations: [{ index: 1, stakeHex: rewardHex(STAKE_HASH), dRepHex: DREP_HEX }],
    },
    false,
    "UNDELEGATE",
    { outputs: [{ address: ADDRESS, value: "4800000", paymentKey: PAYMENT_HASH, tokens: [] }] },
  ],
  [
    "a vote delegation with a reward withdrawal",
    { voteDelegations: [{ index: 0, stakeHex: rewardHex(STAKE_HASH), dRepHex: DREP_HEX }] },
    false,
    "DELEGATE_VOTE",
    {
      withdrawals: [
        {
          stakeCredential: { type: HashType.ADDRESS, key: STAKE_HASH },
          stakeHex: rewardHex(STAKE_HASH),
          amount: "1000000",
        },
      ],
      outputs: [{ address: ADDRESS, value: "3800000", paymentKey: PAYMENT_HASH, tokens: [] }],
    },
  ],
  ...(
    [
      ["a reward claim", "WITHDRAW_UNBONDED", "5800000", undefined, "1000000"],
      ["a failed reward claim", "FEES", "5800000", false, "1000000"],
      ["a withdrawal that also sends ADA", "OUT", "3800000", undefined, "1000000"],
      ["a withdrawal of zero rewards", "FEES", "4800000", undefined, "0"],
    ] as const
  ).map(([name, type, output, status, amount]): Scenario => [
    name,
    {},
    false,
    type,
    {
      status,
      withdrawals: [
        {
          stakeCredential: { type: HashType.ADDRESS, key: STAKE_HASH },
          stakeHex: rewardHex(STAKE_HASH),
          amount,
        },
      ],
      outputs: [{ address: ADDRESS, value: output, paymentKey: PAYMENT_HASH, tokens: [] }],
    },
  ]),
  [
    "a plain fee",
    {},
    false,
    "FEES",
    { outputs: [{ address: ADDRESS, value: "4800000", paymentKey: PAYMENT_HASH, tokens: [] }] },
  ],
  ["a pool delegation", { stakeDelegations: [ownDelegation] }, false, "DELEGATE"],
  [
    "a de-registration",
    { stakeDeRegsConway: [{ index: 0, stakeHex: rewardHex(STAKE_HASH), deposit: "2000000" }] },
    false,
    "UNDELEGATE",
  ],
  [
    "another account's vote delegation",
    { voteDelegations: [{ index: 0, stakeHex: rewardHex(FOREIGN_STAKE_HASH), dRepHex: "2" }] },
    true,
    "IN",
  ],
  ["another account's pool delegation", { stakeDelegations: [foreignDelegation] }, true, "IN"],
  [
    "another account's de-registration",
    {
      stakeDeRegsConway: [
        { index: 0, stakeHex: rewardHex(FOREIGN_STAKE_HASH), deposit: "2000000" },
      ],
    },
    true,
    "IN",
  ],
];

function makeTx(
  certificate: Partial<TransactionCertificates>,
  incoming: boolean,
  overrides: Partial<APITransaction> = {},
): APITransaction {
  return {
    fees: "200000",
    hash: "tx-hash",
    timestamp: "2024-01-01T00:00:00.000Z",
    blockHeight: 1000,
    inputs: [
      {
        txId: "in-0",
        index: 0,
        address: ADDRESS,
        value: incoming ? "10000000" : "5000000",
        paymentKey: incoming ? OTHER_PAYMENT_HASH : PAYMENT_HASH,
        tokens: [],
      },
    ],
    outputs: [{ address: ADDRESS, value: "2800000", paymentKey: PAYMENT_HASH, tokens: [] }],
    certificate: { ...noCertificates, ...certificate },
    ...overrides,
  };
}

function viaLedgerWallet(tx: APITransaction) {
  const credentials: Record<string, PaymentCredential> = {
    [PAYMENT_HASH]: { key: PAYMENT_HASH } as PaymentCredential,
  };
  const op = mapTxToAccountOperation(
    tx,
    "accountId",
    credentials,
    { key: STAKE_HASH } as never,
    [],
    {
      currency: { id: "cardano", units: [{ name: "Cardano", code: "ADA", magnitude: 6 }] },
    } as never,
    { stakeKeyDeposit: "2000000" } as never,
  );
  return {
    type: op.type,
    voteTarget: op.extra.voteTarget,
    value: op.value.toString(),
    fee: op.fee.toString(),
  };
}

const feeReadded = new Set<string>(["OUT", "FEES", "DELEGATE", "UNDELEGATE", "DELEGATE_VOTE"]);

async function viaCoinModuleApi(tx: APITransaction) {
  jest.mocked(network).mockImplementation(((req: { url?: string }) =>
    Promise.resolve({
      data: req.url?.includes("/network/info")
        ? { protocolParams: { stakeKeyDeposit: "2000000" } }
        : { transactions: [tx], pageNo: 1, limit: 50, blockHeight: 0 },
    })) as never);
  const { items } = await listOperations(config, "cardano", ADDRESS, {
    limit: 100,
  } as ListOperationsOptions);
  const [item] = items;
  // The generic adapter adds the fee back to the value of these types.
  const value = feeReadded.has(item.type) ? item.value + item.tx.fees : item.value;
  const familyExtra = item.details?.familyExtra as { voteTarget?: unknown } | undefined;
  return {
    type: item.type,
    voteTarget: familyExtra?.voteTarget,
    value: value.toString(),
    fee: item.tx.fees.toString(),
  };
}

describe("operation classification", () => {
  it.each(scenarios)(
    "gives Ledger Wallet and the coin module API the same result for %s",
    // A rest parameter: jest reads a fixed fifth parameter as a `done` callback for rows without overrides.
    async (...[, certificate, incoming, type, overrides]: Scenario) => {
      const tx = makeTx(certificate, incoming, overrides);
      const legacy = viaLedgerWallet(tx);

      expect(legacy.type).toBe(type);
      expect(legacy).toEqual(await viaCoinModuleApi(tx));
    },
  );
});
