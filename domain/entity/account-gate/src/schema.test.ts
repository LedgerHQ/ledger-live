import { mockAddressAccountDescriptor } from "@domain/entity-account-descriptor/schema.mock";
import { computeAccountUUID } from "@domain/entity-account/schema.mock";
import {
  AccountAssetGateSchema,
  AccountGateResultSchema,
  AccountGateStateSchema,
  AssetGateResultSchema,
  initialAccountGateState,
} from "./schema";
import { mockAccountGate, mockAssetGate } from "./schema.mock";

describe("AccountGateResultSchema", () => {
  it("should accept an account ready to transact", () => {
    expect(AccountGateResultSchema.parse(mockAccountGate())).toEqual({ gate: null });
  });

  it("should accept the onboarding gate", () => {
    const gate = { type: "onboarding" } as const;
    expect(mockAccountGate({ gate })).toEqual({ gate });
  });

  it("should reject an account activation gate: readiness does not block a send", () => {
    expect(
      AccountGateResultSchema.safeParse({ gate: { type: "activation", reason: "unrevealed" } })
        .success,
    ).toBe(false);
  });

  it("should reject a result that leaves the account gate out", () => {
    expect(AccountGateResultSchema.safeParse({}).success).toBe(false);
  });
});

describe("AssetGateResultSchema", () => {
  it("should accept an asset without a gate", () => {
    expect(AssetGateResultSchema.parse(mockAssetGate())).toEqual({ gate: null });
  });

  it("should accept the activation gate", () => {
    const gate = { type: "activation" } as const;
    expect(mockAssetGate({ gate })).toEqual({ gate });
  });

  it("should reject a gate other than an activation", () => {
    expect(AssetGateResultSchema.safeParse({ gate: { type: "unknown" } }).success).toBe(false);
  });

  it("should reject a result that leaves the asset gate out", () => {
    expect(AssetGateResultSchema.safeParse({}).success).toBe(false);
  });
});

describe("AccountAssetGateSchema", () => {
  it("should accept the gate of a token", () => {
    const read = { assetId: "hedera/hts/usdc_0.0.456858", gate: { type: "activation" } };
    expect(AccountAssetGateSchema.parse(read)).toEqual(read);
  });

  it("should reject a gate that names no asset", () => {
    expect(AccountAssetGateSchema.safeParse({ gate: null }).success).toBe(false);
  });
});

describe("AccountGateStateSchema", () => {
  const accountUUID = computeAccountUUID(mockAddressAccountDescriptor());
  const asset = { revision: 0, ...mockAssetGate() };

  it("should accept an empty initial state", () => {
    expect(AccountGateStateSchema.parse(initialAccountGateState)).toEqual({});
  });

  it("should accept the account and its assets keyed by an AccountUUID", () => {
    const stored = {
      [accountUUID]: {
        account: { revision: 1, ...mockAccountGate() },
        assets: { ethereum: asset },
      },
    };
    expect(AccountGateStateSchema.parse(stored)).toEqual(stored);
  });

  it("should accept assets read before the account", () => {
    const stored = { [accountUUID]: { assets: { ethereum: asset } } };
    expect(AccountGateStateSchema.parse(stored)).toEqual(stored);
  });

  it("should reject a key that is not an AccountUUID", () => {
    expect(AccountGateStateSchema.safeParse({ nope: { assets: {} } }).success).toBe(false);
  });
});
