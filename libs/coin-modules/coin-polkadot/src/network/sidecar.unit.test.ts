import BigNumber from "bignumber.js";
import { HttpResponse, http } from "msw";
import type { PolkadotCoinConfig } from "../config";
import { polkadotMainnetConfigValue, polkadotStakingConfigValue } from "../test/config.fixture";
import * as node from "./node";
import {
  DEFAULT_STAKING_PROGRESS,
  getAccount,
  getBalances,
  getExtrinsic,
  getMetadata,
  getRegistry,
  getStakingProgress,
  isElectionClosed,
  verifyValidatorAddresses,
} from "./sidecar";
import mockServer, { SIDECAR_BASE_URL_TEST } from "./sidecar.mock";
import { SidecarAccountBalanceInfo, SidecarStakingInfo } from "./types";

jest.mock("./node", () => ({
  fetchConstants: jest.fn(),
  fetchStakingInfo: jest.fn(),
  fetchValidators: jest.fn(),
  fetchNominations: jest.fn(),
}));

beforeAll(() => mockServer.listen({ onUnhandledRequest: "error" }));
afterEach(() => mockServer.resetHandlers());
afterAll(() => mockServer.close());
const currencyId = "assethub_polkadot";
const logger = jest.fn();
const config: PolkadotCoinConfig = {
  ...polkadotStakingConfigValue,
  node: { url: "https://httpbin.org/" },
  sidecar: { url: SIDECAR_BASE_URL_TEST },
  indexer: { url: "https://explorers.api.live.ledger.com/blockchain/dot_asset_hub" },
  hasBeenMigrated: true,
};

describe("getAccount", () => {
  let balanceResponseStub: Partial<SidecarAccountBalanceInfo> = {};

  beforeEach(() => {
    mockServer.use(
      http.get(`${SIDECAR_BASE_URL_TEST}/accounts/:addr/balance-info`, () => {
        return HttpResponse.json(balanceResponseStub);
      }),
    );
  });

  it("should return no staking info when no controller found", async () => {
    balanceResponseStub = {
      at: {
        height: "0",
        hash: "",
      },
      nonce: "1",
      transferable: "10000000000",
      reserved: "220000000000", // bonded
      free: "30000000000",
    };

    mockServer.use(
      http.get(`${SIDECAR_BASE_URL_TEST}/pallets/staking/storage/activeEra`, () => {
        return HttpResponse.json(undefined);
      }),
    );

    const lockedBalance = new BigNumber(balanceResponseStub.reserved!);
    const computedBalance = new BigNumber(balanceResponseStub.free!).plus(lockedBalance);

    const account = await getAccount(logger, config, "addr", currencyId);
    expect(account).toMatchObject({
      blockHeight: Number(balanceResponseStub.at!.height),
      balance: computedBalance,
      spendableBalance: new BigNumber(balanceResponseStub.transferable!),
      nonce: Number(balanceResponseStub.nonce!),
      lockedBalance: lockedBalance,
      controller: null,
      stash: null,
      unlockedBalance: new BigNumber(0),
      unlockingBalance: new BigNumber(0),
    });
  });

  it("should return no staking info when account is not a stash", async () => {
    balanceResponseStub = {
      at: {
        height: "0",
        hash: "",
      },
      nonce: "1",
      transferable: "10000000000",
      reserved: "220000000000", // bonded
      free: "30000000000",
    };

    jest
      .spyOn(node.default, "fetchStakingInfo")
      .mockResolvedValue(undefined as unknown as SidecarStakingInfo);

    mockServer.use(
      http.get(`${SIDECAR_BASE_URL_TEST}/pallets/staking/storage/bonded`, ({ request }) => {
        const url = new URL(request.url);
        const keys = url.searchParams.get("keys[]");

        if (keys === "addr") {
          return HttpResponse.json({ value: {} });
        }

        return HttpResponse.json(undefined);
      }),
    );

    mockServer.use(
      http.get(`${SIDECAR_BASE_URL_TEST}/pallets/staking/storage/activeEra`, () => {
        return HttpResponse.json({});
      }),
    );

    const lockedBalance = new BigNumber(balanceResponseStub.reserved!);
    const computedBalance = new BigNumber(balanceResponseStub.free!).plus(lockedBalance);

    const account = await getAccount(logger, config, "addr", currencyId);
    expect(account).toMatchObject({
      blockHeight: Number(balanceResponseStub.at!.height),
      balance: computedBalance,
      spendableBalance: new BigNumber(balanceResponseStub.transferable!),
      nonce: Number(balanceResponseStub.nonce!),
      lockedBalance: lockedBalance,
      controller: {},
      stash: null,
      unlockedBalance: new BigNumber(0),
      unlockingBalance: new BigNumber(0),
    });
  });

  it("should correctly set balance and staking info of the account", async () => {
    balanceResponseStub = {
      at: {
        height: "0",
        hash: "",
      },
      nonce: "1",
      transferable: "10000000000",
      reserved: "220000000000", // bonded
      free: "30000000000",
    };

    const now = new Date();
    // Here, we count the number of day for the new year, to keep unlocking not unlocked yet
    // An estimation completion date is generated from this
    // So for unlocked, we put 1 to make them outdated
    // And for others, we put a number of day to make a completion date for next year (test will pass, nevermind the current date)
    const daysCountForNextYear = (now.getFullYear() + 2 - 1970) * 365;
    const stakingInfoResponseStub = {
      staking: {
        unlocking: [
          {
            // unbonded
            value: "40000000000",
            era: "1",
          },
          {
            // unbonded
            value: "50000000000",
            era: "1",
          },
          {
            // unbonding
            value: "60000000000",
            era: daysCountForNextYear,
          },
          {
            // unbonding
            value: "70000000000",
            era: daysCountForNextYear,
          },
        ],
      },
    };

    jest
      .spyOn(node.default, "fetchStakingInfo")
      .mockResolvedValue(stakingInfoResponseStub as SidecarStakingInfo);

    mockServer.use(
      http.get(`${SIDECAR_BASE_URL_TEST}/pallets/staking/storage/bonded`, ({ request }) => {
        const url = new URL(request.url);
        const keys = url.searchParams.get("keys[]");

        if (keys === "addr") {
          return HttpResponse.json({ value: {} });
        }

        return HttpResponse.json(undefined);
      }),
    );
    mockServer.use(
      http.get(`${SIDECAR_BASE_URL_TEST}/pallets/staking/storage/activeEra`, () => {
        return HttpResponse.json({});
      }),
    );

    const lockedBalance = new BigNumber(balanceResponseStub.reserved!);
    const unlockedBalance = new BigNumber(stakingInfoResponseStub.staking.unlocking[0].value).plus(
      new BigNumber(stakingInfoResponseStub.staking.unlocking[1].value),
    );
    const unlockingBalance = new BigNumber(
      stakingInfoResponseStub.staking.unlocking
        .map(u => u.value)
        .reduce((value, newValue) => value + Number(newValue), 0),
    );
    const computedBalance = new BigNumber(balanceResponseStub.free!)
      .plus(lockedBalance.minus(unlockingBalance))
      .plus(unlockingBalance.minus(unlockedBalance));

    const account = await getAccount(logger, config, "addr", currencyId);
    expect(account).toMatchObject({
      blockHeight: Number(balanceResponseStub.at!.height),
      balance: computedBalance,
      spendableBalance: new BigNumber(balanceResponseStub.transferable!),
      nonce: Number(balanceResponseStub.nonce!),
      lockedBalance: lockedBalance,
      controller: {},
      stash: null,
      unlockedBalance: unlockedBalance,
      unlockingBalance: unlockingBalance,
    });
  });

  it("logs through the injected logger when fetching nominations fails", async () => {
    balanceResponseStub = {
      at: {
        height: "0",
        hash: "",
      },
      nonce: "1",
      transferable: "10000000000",
      reserved: "220000000000",
      free: "30000000000",
    };
    const error = new Error("node unreachable");
    jest.mocked(node.default.fetchNominations).mockRejectedValueOnce(error);
    const nominationsLogger = jest.fn();

    await getAccount(nominationsLogger, config, "addr", currencyId);

    expect(nominationsLogger).toHaveBeenCalledWith("polkadot", "failed to fetch nominations addr", {
      error,
    });
  });
});

describe("getBalances", () => {
  it("should have no spendable balance nor locked balance when API does not return them", async () => {
    const balanceResponseStub = {
      at: {
        height: "0",
        hash: "",
      },
      nonce: "1",
      free: "30000000000",
    };

    mockServer.use(
      http.get(`${SIDECAR_BASE_URL_TEST}/accounts/:addr/balance-info`, () => {
        return HttpResponse.json(balanceResponseStub);
      }),
    );

    const account = await getBalances(config, "addr");
    expect(account).toMatchObject({
      blockHeight: Number(balanceResponseStub.at!.height),
      balance: new BigNumber(balanceResponseStub.free!),
      spendableBalance: new BigNumber(0),
      nonce: Number(balanceResponseStub.nonce!),
      lockedBalance: new BigNumber(0),
    });
  });
});

describe("getRegistry", () => {
  it("works", async () => {
    const { registry, extrinsics } = await getRegistry(config, currencyId);
    expect(registry).not.toBeNull();
    expect(extrinsics).not.toBeNull();
  });
});

describe("getExtrinsic", () => {
  it("returns the extrinsic at the given index of the block, with its events and no fee estimate", async () => {
    const extrinsic = {
      hash: "0xe54d",
      events: [{ method: { pallet: "assets", method: "Withdrawn" }, data: ["1337"] }],
    };
    const extrinsicEndpoint = jest.fn(
      (_blockId: string, _index: string, _noFees: string | null) => ({
        at: { height: "23922051", hash: "0x9030" },
        extrinsics: extrinsic,
      }),
    );
    mockServer.use(
      http.get(
        `${SIDECAR_BASE_URL_TEST}/blocks/:blockId/extrinsics/:index`,
        ({ params, request }) =>
          HttpResponse.json(
            extrinsicEndpoint(
              String(params.blockId),
              String(params.index),
              new URL(request.url).searchParams.get("noFees"),
            ),
          ),
      ),
    );

    const result = await getExtrinsic(config, 23922051, 2, currencyId);

    expect(extrinsicEndpoint).toHaveBeenCalledWith("23922051", "2", "true");
    expect(result).toEqual(extrinsic);
  });
});

describe("getMetadata", () => {
  it("should POST callData, includedInExtrinsic, and includedInSignedData to /transaction/metadata-blob", async () => {
    const callData = "0x0a0300abcdef";
    const includedInExtrinsic = "0xf50020000001";
    const includedInSignedData = "0x" + "aa".repeat(105);

    const result = await getMetadata(
      config,
      callData,
      includedInExtrinsic,
      includedInSignedData,
      currencyId,
    );

    expect(result).toEqual({ metadataBlob: "0xdeadbeef", metadataHash: "0x1234" });
  });

  it("should send the correct body structure to sidecar metadata blob endpoint", async () => {
    let capturedBody: Record<string, unknown> = {};
    mockServer.use(
      http.post(`${SIDECAR_BASE_URL_TEST}/transaction/metadata-blob`, async ({ request }) => {
        capturedBody = (await request.json()) as Record<string, unknown>;
        return HttpResponse.json({
          at: { hash: "0x00", height: "1" },
          metadataHash: "0x00",
          metadataBlob: "0xcafe",
          specVersion: "1",
          specName: "test",
          base58Prefix: "0",
          decimals: "10",
          tokenSymbol: "DOT",
        });
      }),
    );

    const callData = "0x0a03001234";
    const includedInExtrinsic = "0xf50004000001";
    const includedInSignedData = "0x" + "bb".repeat(105);

    await getMetadata(config, callData, includedInExtrinsic, includedInSignedData, currencyId);

    expect(capturedBody).toEqual({
      callData,
      includedInExtrinsic,
      includedInSignedData,
    });
  });
});

const progressResponse = (height: string, toggleEstimate: string) =>
  HttpResponse.json({
    at: { height, hash: "" },
    activeEra: "10",
    forceEra: "NotForcing",
    nextSessionEstimate: null,
    unappliedSlashes: null,
    electionStatus: { status: { Close: null }, toggleEstimate },
  });

describe("getStakingProgress", () => {
  it("returns the default progress when the staking feature is not active", async () => {
    const progress = await getStakingProgress(logger, polkadotMainnetConfigValue, currencyId);

    expect(progress).toEqual(DEFAULT_STAKING_PROGRESS);
  });

  it("considers the election open within the default threshold of 25 blocks", async () => {
    mockServer.use(
      http.get(`${SIDECAR_BASE_URL_TEST}/pallets/staking/progress`, () =>
        progressResponse("980", "1000"),
      ),
    );

    const progress = await getStakingProgress(logger, config, currencyId);

    expect(progress.electionClosed).toEqual(false);
  });

  it("considers the election closed outside the default threshold of 25 blocks", async () => {
    mockServer.use(
      http.get(`${SIDECAR_BASE_URL_TEST}/pallets/staking/progress`, () =>
        progressResponse("970", "1000"),
      ),
    );

    const progress = await getStakingProgress(logger, config, currencyId);

    expect(progress.electionClosed).toEqual(true);
  });

  it("uses the configured election status threshold", async () => {
    mockServer.use(
      http.get(`${SIDECAR_BASE_URL_TEST}/pallets/staking/progress`, () =>
        progressResponse("980", "1000"),
      ),
    );

    const progress = await getStakingProgress(
      logger,
      { ...config, staking: { electionStatusThreshold: 5 } },
      currencyId,
    );

    expect(progress.electionClosed).toEqual(true);
  });

  it("logs through the injected logger when the chain constants cannot be fetched", async () => {
    mockServer.use(
      http.get(`${SIDECAR_BASE_URL_TEST}/pallets/staking/consts`, () =>
        HttpResponse.json({}, { status: 404 }),
      ),
    );
    const constsLogger = jest.fn();

    await getStakingProgress(constsLogger, config, "assethub_westend");

    expect(constsLogger).toHaveBeenCalledWith(
      "polkadot/sidecar",
      "failed to fetch staking consts, using fallbacks",
      { error: expect.anything() },
    );
  });
});

describe("isElectionClosed", () => {
  it("returns true without calling the sidecar when the staking feature is not active", async () => {
    const isClosed = await isElectionClosed(polkadotMainnetConfigValue, currencyId);

    expect(isClosed).toEqual(true);
  });
});

describe("verifyValidatorAddresses", () => {
  const validatorFields = {
    identity: null,
    own: "0",
    total: "0",
    nominatorsCount: 0,
    commission: "0",
    rewardsPoints: null,
    isElected: false,
    isOversubscribed: false,
  };

  beforeEach(() => {
    jest.mocked(node.default.fetchValidators).mockResolvedValue([
      { ...validatorFields, accountId: "open", isBlocked: false },
      { ...validatorFields, accountId: "blocked", isBlocked: true },
    ]);
  });

  it("returns blocked and unknown validators", async () => {
    const result = await verifyValidatorAddresses(config, ["open", "blocked", "unknown"]);

    expect(result).toEqual(["blocked", "unknown"]);
  });

  it("accepts a blocked validator that is already nominated", async () => {
    const result = await verifyValidatorAddresses(config, ["open", "blocked"], ["blocked"]);

    expect(result).toEqual([]);
  });
});
