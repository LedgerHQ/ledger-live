/* eslint-disable @typescript-eslint/consistent-type-assertions */
import BigNumber from "bignumber.js";
import type { AssetInfo, Operation } from "@ledgerhq/coin-module-framework/api/types";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import type { TokenCurrency } from "@domain/entity-currency-token";
import type { CryptoAssetsStore } from "@ledgerhq/types-live";
import { createNetworkApi, type MultiversXNetworkApi } from "@ledgerhq/coin-multiversx/network/api";
import { buildDelegation } from "@ledgerhq/coin-multiversx/test/fixtures";
import type { MultiversXDelegation } from "@ledgerhq/coin-multiversx/types";
import { LiveConfig } from "@ledgerhq/live-config/LiveConfig";
import { adaptCoreOperationToLiveOperation } from "../../../bridge/generic-coin-framework/utils";
import { esdtToken } from "../__mocks__/esdt.mock";
import multiversxBridge, {
  buildAccountShape,
  getAssetFromToken,
  getTokenFromAsset,
  computeIntentType,
  getDeviceSignOptions,
  describeOptimisticOperation,
} from "./api";

jest.mock("@ledgerhq/ledger-wallet-framework/cryptoAssetsStore");
jest.mock("@ledgerhq/coin-multiversx/network/api", () => ({
  createNetworkApi: jest.fn(),
}));

const multiversx = getCryptoCurrencyById("elrond");

const SENDER = "erd15kvyqlm0ee0j30ghayvdsn0a9tfnfjfzs63txxxh4fu2x37egh7qz48ypm";
const RELAYER = "erd1y9upyp2e4udn9ehxfam5l7gd5upenan9skg3mfm85f36qsvrpr5q4sgqfv";

function makeSentOperation(feesPayer: string): Operation {
  return {
    id: "op",
    type: "OUT",
    senders: [SENDER],
    recipients: [],
    value: 1000n,
    asset: { type: "native" },
    tx: {
      hash: "hash",
      block: { height: 1, hash: "block", time: new Date(0) },
      fees: 50n,
      feesAsset: { type: "native" },
      date: new Date(0),
      failed: false,
      feesPayer,
    },
  };
}

function adaptSentOperation(feesPayer: string) {
  const rule = multiversxBridge(multiversx).excludesFeesPaidByOthers
    ? { accountAddress: SENDER }
    : undefined;
  return adaptCoreOperationToLiveOperation(
    "account",
    makeSentOperation(feesPayer),
    undefined,
    rule,
  );
}

function makeDelegation(contract: string, undelegated: [string, number][]): MultiversXDelegation {
  return {
    ...buildDelegation("1000000000000000000"),
    contract,
    userUndelegatedList: undelegated.map(([amount, seconds]) => ({ amount, seconds })),
  };
}

describe("multiversx bridge", () => {
  describe("computeIntentType", () => {
    it.each([
      [{ mode: "send" }, "send"],
      [{}, "send"],
      [{ mode: undefined }, "send"],
      [{ mode: "delegate" }, "delegate"],
      [{ mode: "unDelegate" }, "unDelegate"],
      [{ mode: "claimRewards" }, "claimRewards"],
      [{ mode: "withdraw" }, "withdraw"],
      [{ mode: "reDelegateRewards" }, "reDelegateRewards"],
      [{ mode: "undelegate" }, "unDelegate"],
      [{ mode: "claimReward" }, "claimRewards"],
      [{ mode: "compoundReward" }, "reDelegateRewards"],
    ])("maps %o to %s", (transaction, expected) => {
      expect(computeIntentType(transaction)).toBe(expected);
    });

    it("throws for an unsupported mode", () => {
      expect(() => computeIntentType({ mode: "swap" })).toThrow(
        "Unsupported MultiversX transaction mode: swap",
      );
    });
  });

  describe("getTokenFromAsset", () => {
    const mockFindTokenByAddressInCurrency = jest.fn() as jest.MockedFunction<
      CryptoAssetsStore["findTokenByAddressInCurrency"]
    >;

    (
      jest.requireMock("@ledgerhq/ledger-wallet-framework/cryptoAssetsStore") as {
        getCryptoAssetsStore: jest.Mock;
      }
    ).getCryptoAssetsStore.mockReturnValue({
      findTokenByAddressInCurrency: mockFindTokenByAddressInCurrency,
    });

    afterEach(() => {
      jest.clearAllMocks();
    });

    it("returns undefined when asset type is native", async () => {
      const asset: AssetInfo = { type: "native" };

      const result = await getTokenFromAsset(multiversx, asset);

      expect(result).toBeUndefined();
      expect(mockFindTokenByAddressInCurrency).not.toHaveBeenCalled();
    });

    it("returns undefined when asset has no assetReference", async () => {
      const asset = { type: "esdt" } as AssetInfo;

      const result = await getTokenFromAsset(multiversx, asset);

      expect(result).toBeUndefined();
      expect(mockFindTokenByAddressInCurrency).not.toHaveBeenCalled();
    });

    it("calls findTokenByAddressInCurrency with ESDT SC + identifier", async () => {
      mockFindTokenByAddressInCurrency.mockResolvedValue(esdtToken);
      const asset: AssetInfo = {
        type: "esdt",
        assetReference: "USDC-c76f1f",
        assetOwner: "erd1qqqqqqqqqqqqqqqpqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqzllls8a5w6u",
      };

      const result = await getTokenFromAsset(multiversx, asset);

      expect(mockFindTokenByAddressInCurrency).toHaveBeenCalledWith(
        "erd1qqqqqqqqqqqqqqqpqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqzllls8a5w6u",
        multiversx.id,
        "USDC-c76f1f",
      );
      expect(result).toBe(esdtToken);
    });

    it("returns undefined when token is not found", async () => {
      mockFindTokenByAddressInCurrency.mockResolvedValue(undefined);
      const asset: AssetInfo = {
        type: "esdt",
        assetReference: "UNKNOWN-000000",
        assetOwner: "erd1qqqqqqqqqqqqqqqpqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqzllls8a5w6u",
      };

      const result = await getTokenFromAsset(multiversx, asset);

      expect(result).toBeUndefined();
    });
  });

  describe("getAssetFromToken", () => {
    it("returns correct AssetInfo with all fields mapped properly", () => {
      const result = getAssetFromToken(esdtToken);

      expect(result).toEqual({
        type: "esdt",
        assetReference: "USDC-c76f1f",
        assetOwner: "erd1qqqqqqqqqqqqqqqpqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqzllls8a5w6u",
      });
    });

    it("uses token.tokenType for type", () => {
      const result = getAssetFromToken(esdtToken);

      expect(result?.type).toBe(esdtToken.tokenType);
    });

    it("uses ESDT system SC as assetOwner", () => {
      const result = getAssetFromToken(esdtToken);

      expect(result).toHaveProperty(
        "assetOwner",
        "erd1qqqqqqqqqqqqqqqpqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqzllls8a5w6u",
      );
    });

    it("returns undefined when tokenIdentifier is missing", () => {
      const token = { ...esdtToken, tokenIdentifier: undefined } as unknown as TokenCurrency;

      expect(getAssetFromToken(token)).toBeUndefined();
    });
  });

  describe("getDeviceSignOptions", () => {
    const account = { subAccounts: [{ id: "sub-1", token: esdtToken }] };

    it("passes the token for a sub-account send, which app-multiversx clear-signs with", () => {
      expect(getDeviceSignOptions({ subAccountId: "sub-1" }, account as never)).toEqual({
        token: esdtToken,
      });
    });

    it.each([
      ["a main-account send", {}],
      ["a sub-account the sync has not produced yet", { subAccountId: "sub-unknown" }],
    ])("supplies nothing for %s", (_case, transaction) => {
      expect(getDeviceSignOptions(transaction, account as never)).toBeUndefined();
    });
  });

  describe("describeOptimisticOperation", () => {
    const DELEGATION_CONTRACT = "erd1qqqqqqqqqqqqqpgqxwakt2g7u9atsnr03gqcgmhcv38pt7mkd94q6shuwt";
    const amount = new BigNumber(1000);
    const transaction = { amount, recipient: DELEGATION_CONTRACT };

    function describeMode(mode: string) {
      return describeOptimisticOperation(mode, {} as never, transaction);
    }

    it.each([
      ["undelegate", "UNDELEGATE"],
      ["claimReward", "REWARD"],
      ["compoundReward", "DELEGATE"],
      ["unDelegate", "UNDELEGATE"],
      ["claimRewards", "REWARD"],
      ["reDelegateRewards", "DELEGATE"],
    ])("keeps %s as %s and locks no amount", (mode, type) => {
      const described = describeMode(mode);

      expect(described?.type).toBe(type);
      expect(described?.value?.isZero()).toBe(true);
    });

    it.each(["delegate", "undelegate", "claimReward", "compoundReward", "withdraw"])(
      "gives the %s row its amount and delegation contract",
      mode => {
        expect(describeMode(mode)?.extra).toEqual({ amount, contract: DELEGATION_CONTRACT });
      },
    );

    it("keeps the delegated amount and the generic type of a delegate", () => {
      const described = describeMode("delegate");

      expect(described?.type).toBeUndefined();
      expect(described?.value).toBeUndefined();
    });

    it("records no value for a withdraw that carries the unbonded amount", () => {
      const described = describeMode("withdraw");

      expect(described?.type).toBeUndefined();
      expect(described?.value?.isZero()).toBe(true);
    });

    it("keeps the generic row for send", () => {
      expect(describeMode("send")).toBeUndefined();
    });
  });

  it("fetches validators without staking positions", () => {
    const bridge = multiversxBridge(multiversx);

    expect(bridge.stakingSupported).toBe(true);
    expect(bridge.usesStakingPositions).toBeUndefined();
  });

  describe("buildAccountShape", () => {
    const getAccountDetails = jest.fn();
    const getAccountDelegations = jest.fn();
    const buildMultiversxAccountShape = buildAccountShape(multiversx);

    beforeAll(() => {
      LiveConfig.setConfig({
        config_currency_elrond: {
          type: "object",
          default: {
            apiEndpoint: "https://api.example",
            delegationApiEndpoint: "https://delegations.example",
          },
        },
      } as never);
    });

    beforeEach(() => {
      jest.clearAllMocks();

      jest.mocked(createNetworkApi).mockReturnValue({
        getAccountDetails,
        getAccountDelegations,
      } as unknown as MultiversXNetworkApi);

      getAccountDetails.mockResolvedValue({ balance: "10", nonce: 42, isGuarded: true });
    });

    it("is the bridge's hook and reads the account from the configured endpoints", async () => {
      getAccountDelegations.mockResolvedValue([]);

      await multiversxBridge(multiversx).buildAccountShape?.(SENDER);

      expect(createNetworkApi).toHaveBeenCalledTimes(1);
      expect(createNetworkApi).toHaveBeenCalledWith(
        "https://api.example",
        "https://delegations.example",
      );
      expect(getAccountDetails).toHaveBeenCalledTimes(1);
      expect(getAccountDetails).toHaveBeenCalledWith(SENDER);
      expect(getAccountDelegations).toHaveBeenCalledTimes(1);
      expect(getAccountDelegations).toHaveBeenCalledWith(SENDER);
    });

    it("keeps one delegation per contract, each with its own unbonding entries and timers", async () => {
      const delegations = [
        makeDelegation("erd1contract1", [
          ["100", 3600],
          ["200", 86400],
        ]),
        makeDelegation("erd1contract2", [["300", 0]]),
      ];

      getAccountDelegations.mockResolvedValue(delegations);

      const shape = await buildMultiversxAccountShape(SENDER);

      expect(shape).toEqual({
        multiversxResources: { delegations, nonce: 42, isGuarded: true },
      });
    });

    it("returns an empty delegation list for an account that does not stake", async () => {
      getAccountDelegations.mockResolvedValue([]);

      const shape = await buildMultiversxAccountShape(SENDER);

      expect(shape).toEqual({
        multiversxResources: { nonce: 42, delegations: [], isGuarded: true },
      });
    });

    it("treats a missing Guardian flag as not guarded", async () => {
      getAccountDetails.mockResolvedValue({ balance: "10", nonce: 42 });
      getAccountDelegations.mockResolvedValue([]);

      const shape = await buildMultiversxAccountShape(SENDER);

      expect(shape).toEqual({
        multiversxResources: { nonce: 42, delegations: [], isGuarded: false },
      });
    });
  });

  it("lets validateIntent report a refused fee estimation", () => {
    expect(multiversxBridge(multiversx).validatesRefusedEstimation).toBe(true);
  });

  describe("excludesFeesPaidByOthers", () => {
    it("charges the sender the fee it paid", () => {
      expect(adaptSentOperation(SENDER).value.toString()).toBe("1050");
    });

    it("leaves out the fee a relayer paid", () => {
      expect(adaptSentOperation(RELAYER).value.toString()).toBe("1000");
    });
  });
});
