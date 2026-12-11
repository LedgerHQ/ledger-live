import { AccountDataSourceIdSchema, accountDataReceived } from "@domain/entity-account-data";
import { mockAddressAccountDescriptor } from "@domain/entity-account-descriptor/schema.mock";
import {
  CryptoOrTokenCurrencyIdSchema,
  type CryptoOrTokenCurrencyId,
} from "@domain/entity-currency";
import { computeAccountUUID } from "@domain/entity-account/schema.mock";
import {
  initialAccountGateState,
  type AccountGateResult,
  type AccountGateState,
  type AssetGateResult,
} from "./schema";
import { mockAccountGate, mockAssetGate } from "./schema.mock";
import { mockAccountGateState } from "./slice.mock";
import reducer, { accountGateSlice, selectAccountGate, selectAssetGate } from "./slice";

declare module "@domain/entity-account-data" {
  interface AccountDataRegistry {
    staking: { query: undefined; result: { staked: string } };
  }
}

const accountUUID = computeAccountUUID(mockAddressAccountDescriptor());
const otherAccountUUID = computeAccountUUID(
  mockAddressAccountDescriptor({ key: "0x0000000000000000000000000000000000000001" }),
);
const sourceId = AccountDataSourceIdSchema.parse("s");
const ethereum = CryptoOrTokenCurrencyIdSchema.parse("ethereum");
const usdc = CryptoOrTokenCurrencyIdSchema.parse("ethereum/erc20/usd__coin");
const onboarding = mockAccountGate({ gate: { type: "onboarding" } });
const ready = mockAccountGate();
const held = mockAssetGate();
const toActivate = mockAssetGate({ gate: { type: "activation" } });

const reduce = (...actions: Parameters<typeof accountGateSlice.reducer>[1][]) =>
  actions.reduce<AccountGateState>(accountGateSlice.reducer, initialAccountGateState);

const common = { queryKey: "", requestId: "r", sourceId, append: false, readAt: 0 };

const accountRead = (result: AccountGateResult, { uuid = accountUUID, revision = 0 } = {}) =>
  accountDataReceived({
    ...common,
    kind: "accountGate",
    accountUUID: uuid,
    data: result,
    revision,
  });

const assetRead = (
  result: AssetGateResult,
  {
    assetId = ethereum,
    revision = 0,
  }: { assetId?: CryptoOrTokenCurrencyId; revision?: number } = {},
) =>
  accountDataReceived({
    ...common,
    kind: "assetGate",
    accountUUID,
    data: { assetId, gate: result.gate },
    revision,
  });

describe("accountGateSlice", () => {
  it("should start from the initial state", () => {
    expect(reducer(undefined, { type: "" })).toEqual(initialAccountGateState);
  });

  it("should store the account gate without any asset", () => {
    expect(reduce(accountRead(ready))[accountUUID]).toEqual({
      account: { revision: 0, gate: null },
      assets: {},
    });
  });

  it("should store an asset gate without the account gate", () => {
    expect(reduce(assetRead(toActivate, { assetId: usdc }))[accountUUID]).toEqual({
      assets: { [usdc]: { revision: 0, gate: { type: "activation" } } },
    });
  });

  it("should keep the account gate and each asset gate apart", () => {
    const state = reduce(
      accountRead(ready),
      assetRead(held),
      assetRead(toActivate, { assetId: usdc }),
    );
    expect(state[accountUUID]).toEqual({
      account: { revision: 0, gate: null },
      assets: {
        [ethereum]: { revision: 0, gate: null },
        [usdc]: { revision: 0, gate: { type: "activation" } },
      },
    });
  });

  it("should replace the account gate once the account is onboarded", () => {
    expect(reduce(accountRead(onboarding), accountRead(ready))[accountUUID]?.account?.gate).toBe(
      null,
    );
  });

  it("should keep the newer account gate when an older answer arrives", () => {
    const state = reduce(
      accountRead(ready, { revision: 2 }),
      accountRead(onboarding, { revision: 1 }),
    );
    expect(state[accountUUID]?.account).toEqual({ revision: 2, gate: null });
  });

  it("should keep the newer asset gate when an older answer arrives", () => {
    const state = reduce(assetRead(held, { revision: 2 }), assetRead(toActivate, { revision: 1 }));
    expect(state[accountUUID]?.assets[ethereum]).toEqual({ revision: 2, gate: null });
  });

  it("should guard the account and the assets with their own revisions", () => {
    const state = reduce(assetRead(held, { revision: 5 }), accountRead(ready, { revision: 1 }));
    expect(state[accountUUID]?.account).toEqual({ revision: 1, gate: null });
    expect(state[accountUUID]?.assets[ethereum]).toEqual({ revision: 5, gate: null });
  });

  it("should leave the other account unchanged when one account is updated", () => {
    expect(
      reduce(accountRead(onboarding, { uuid: otherAccountUUID }), accountRead(ready))[
        otherAccountUUID
      ]?.account?.gate,
    ).toEqual({ type: "onboarding" });
  });

  it.each([
    { kind: "accountGate", accountUUID: "__proto__", data: ready },
    { kind: "assetGate", accountUUID: "constructor", data: { assetId: "ethereum", gate: null } },
    { kind: "assetGate", accountUUID, data: { assetId: "__proto__", gate: null } },
    { kind: "accountGate", accountUUID: "toString", data: ready },
    { kind: "assetGate", accountUUID, data: { assetId: "hasOwnProperty", gate: null } },
  ])("should skip an answer keyed by an inherited key: %o", payload => {
    const state = reducer(initialAccountGateState, {
      type: "accountData/received",
      payload: { ...common, ...payload, revision: 0 },
    });
    expect(state).toEqual({});
    expect(Object.prototype).not.toHaveProperty("account");
  });

  it("should keep the stored gates when another kind is received", () => {
    const state = reduce(
      accountRead(ready),
      accountDataReceived({
        ...common,
        kind: "staking",
        accountUUID,
        data: { staked: "1" },
        revision: 0,
      }),
    );
    expect(state[accountUUID]?.account?.gate).toBeNull();
  });
});

const rootState = { accountGate: mockAccountGateState() };

describe("selectAccountGate", () => {
  it("should return the stored gate of the account", () => {
    expect(selectAccountGate(rootState, accountUUID)).toEqual(mockAccountGate());
  });

  it("should return undefined when only assets of the account were read", () => {
    const assetsOnly = { accountGate: { [accountUUID]: { assets: {} } } };
    expect(selectAccountGate(assetsOnly, accountUUID)).toBeUndefined();
  });

  it("should return undefined when the account has no stored gate", () => {
    expect(selectAccountGate(rootState, otherAccountUUID)).toBeUndefined();
  });

  it("should return the same result while the stored gate is unchanged", () => {
    const unrelatedUpdate = { ...rootState, other: {} };
    expect(selectAccountGate(unrelatedUpdate, accountUUID)).toBe(
      selectAccountGate(rootState, accountUUID),
    );
  });
});

describe("selectAssetGate", () => {
  it("should return the stored gate of an asset of the account", () => {
    expect(selectAssetGate(rootState, accountUUID, ethereum)).toEqual(mockAssetGate());
  });

  it("should return undefined when the asset of the account has no stored gate", () => {
    expect(selectAssetGate(rootState, accountUUID, usdc)).toBeUndefined();
  });

  it("should return undefined when the account has no stored gate", () => {
    expect(selectAssetGate(rootState, otherAccountUUID, ethereum)).toBeUndefined();
  });

  it("should return the same result while the stored gate is unchanged", () => {
    const unrelatedUpdate = { ...rootState, other: {} };
    expect(selectAssetGate(unrelatedUpdate, accountUUID, ethereum)).toBe(
      selectAssetGate(rootState, accountUUID, ethereum),
    );
  });
});
