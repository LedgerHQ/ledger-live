import { AccountDataSourceIdSchema, accountDataReceived } from "@domain/entity-account-data";
import { mockAddressAccountDescriptor } from "@domain/entity-account-descriptor/schema.mock";
import { computeAccountUUID } from "@domain/entity-account/schema.mock";
import {
  AccountTronStateSchema,
  TronAccountResourcesSchema,
  initialAccountTronState,
} from "./schema";
import { mockTronAccountResources } from "./schema.mock";
import accountTronReducer, { selectTronAccountResources } from "./slice";

const accountUUID = computeAccountUUID(mockAddressAccountDescriptor());
const sourceId = AccountDataSourceIdSchema.parse("coin-module");

describe("TronAccountResourcesSchema", () => {
  it("accepts valid Tron account resources", () => {
    const resources = mockTronAccountResources();
    expect(TronAccountResourcesSchema.parse(resources)).toEqual(resources);
  });

  it("rejects negative amounts", () => {
    expect(
      TronAccountResourcesSchema.safeParse({ ...mockTronAccountResources(), energy: "-1" }).success,
    ).toBe(false);
  });

  it("validates state keyed by AccountUUID", () => {
    expect(AccountTronStateSchema.parse(initialAccountTronState)).toEqual({});
    expect(AccountTronStateSchema.parse({ [accountUUID]: mockTronAccountResources() })).toEqual({
      [accountUUID]: mockTronAccountResources(),
    });
  });
});

describe("accountTronSlice", () => {
  it("stores tronResources received for an account", () => {
    const data = mockTronAccountResources();
    const state = accountTronReducer(
      initialAccountTronState,
      accountDataReceived({
        kind: "tronResources",
        accountUUID,
        queryKey: "",
        data,
        sourceId,
        readAt: 1,
        requestId: "req-1",
        append: false,
        revision: 1,
      }),
    );

    expect(selectTronAccountResources({ accountTron: state }, accountUUID)).toEqual(data);
  });
});
