import { estimateFees } from "./estimateFees";
import type {
  TransactionIntent,
  StakingTransactionIntent,
} from "@ledgerhq/coin-module-framework/api/index";
import { GAS, MIN_GAS_LIMIT } from "../../constants";
import { getFees } from "../../network/sdk";
import type { Transaction } from "../../types";
import {
  buildClaimRewardsData,
  buildDelegateData,
  buildESDTTransferData,
  buildReDelegateData,
  buildUnDelegateData,
  buildWithdrawData,
} from "../utils";

const SENDER = "erd1spyavw0956vq68xj8y4tenjpq2wd5a9p2c6j8gsz7ztyrnpxrruqzu66jx";
const TOKEN = "USDC-c76f1f";

// Fees worked out by hand, not from the code. Delegate and withdraw match mainnet transactions
// (75M gas limit, 8 data bytes).
const MODES = [
  {
    name: "native transfer",
    intent: makeNativeIntent(),
    gasLimit: MIN_GAS_LIMIT,
    data: undefined,
    fee: 50_000_000_000_000n,
  },
  {
    name: "ESDT transfer",
    intent: makeEsdtIntent(),
    gasLimit: GAS.ESDT_TRANSFER,
    data: buildESDTTransferData(TOKEN, 1000n),
    fee: 113_900_000_000_000n,
  },
  {
    name: "delegate",
    intent: makeStakingIntent("delegate"),
    gasLimit: GAS.DELEGATE,
    data: buildDelegateData(),
    fee: 811_380_000_000_000n,
  },
  {
    name: "unDelegate",
    intent: makeStakingIntent("unDelegate"),
    gasLimit: GAS.DELEGATE,
    data: buildUnDelegateData(1000n),
    fee: 821_775_000_000_000n,
  },
  {
    name: "withdraw",
    intent: makeStakingIntent("withdraw"),
    gasLimit: GAS.DELEGATE,
    data: buildWithdrawData(),
    fee: 811_380_000_000_000n,
  },
  {
    name: "reDelegateRewards",
    intent: makeStakingIntent("reDelegateRewards"),
    gasLimit: GAS.DELEGATE,
    data: buildReDelegateData(),
    fee: 824_745_000_000_000n,
  },
  {
    name: "claimRewards",
    intent: makeStakingIntent("claimRewards"),
    gasLimit: GAS.CLAIM,
    data: buildClaimRewardsData(),
    fee: 127_320_000_000_000n,
  },
];

function makeNativeIntent(): TransactionIntent {
  return {
    intentType: "transaction",
    type: "send",
    sender: SENDER,
    recipient: SENDER,
    amount: 1000n,
    asset: { type: "native" },
  };
}

function makeEsdtIntent(amount = 1000n): TransactionIntent {
  return {
    ...makeNativeIntent(),
    amount,
    asset: { type: "esdt", assetReference: TOKEN },
  };
}

function makeStakingIntent(type: string, amount = 1000n): StakingTransactionIntent {
  return { ...makeNativeIntent(), type, amount } as unknown as StakingTransactionIntent;
}

describe("estimateFees", () => {
  describe.each(MODES)("$name", ({ intent, gasLimit, data, fee }) => {
    it("applies the gas price modifier and the data cost", async () => {
      const result = await estimateFees(intent);
      expect(result.value).toBe(fee);
      expect(result.parameters).toEqual({ gasLimit });
    });

    it("matches the legacy fee computation", async () => {
      const legacy = await getFees({ data, gasLimit } as unknown as Transaction);
      const result = await estimateFees(intent);
      expect(result.value).toBe(BigInt(legacy.toFixed()));
    });
  });

  it("charges more for a longer data field of the same mode", async () => {
    const short = await estimateFees(makeStakingIntent("unDelegate", 1000n));
    const long = await estimateFees(makeStakingIntent("unDelegate", 10n ** 18n));
    expect(short.value).toBe(821_775_000_000_000n);
    expect(long.value).toBe(839_595_000_000_000n);
  });

  it("uses customFeesParameters.gasLimit when provided (number)", async () => {
    const fee = await estimateFees(makeNativeIntent(), { gasLimit: 99999 });
    expect(fee.value).toBe(50_499_990_000_000n);
    expect(fee.parameters).toEqual({ gasLimit: 99999 });
  });

  it("accepts a bigint gasLimit without a type assertion", async () => {
    const fee = await estimateFees(makeNativeIntent(), { gasLimit: 99999n });
    expect(fee.value).toBe(50_499_990_000_000n);
  });

  it("prices a custom gasLimit with the data cost of the mode", async () => {
    const fee = await estimateFees(makeStakingIntent("delegate"), { gasLimit: 12_000_000 });
    expect(fee.value).toBe(181_380_000_000_000n);
  });

  it("throws when the gasLimit is below the gas needed for the data", async () => {
    await expect(estimateFees(makeStakingIntent("delegate"), { gasLimit: 50000 })).rejects.toThrow(
      "Gas limit 50000 is below the 62000 needed for the data",
    );
  });
});
