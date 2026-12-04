import { AccountDataSourceIdSchema, accountDataReceived } from "@domain/entity-account-data";
import { mockAddressAccountDescriptor } from "@domain/entity-account-descriptor/schema.mock";
import { computeAccountUUID } from "@domain/entity-account/schema.mock";
import { initialAccountFamilyTronState } from "./schema";
import { mockAccountTronResources } from "./schema.mock";
import accountFamilyTronReducer, { selectAccountTronResources } from "./slice";

const accountUUID = computeAccountUUID(mockAddressAccountDescriptor());
const sourceId = AccountDataSourceIdSchema.parse("full-sync");

describe("accountFamilyTronSlice", () => {
  it("returns the initial state on an unknown action", () => {
    expect(accountFamilyTronReducer(undefined, { type: "" })).toEqual(
      initialAccountFamilyTronState,
    );
  });

  it("stores the tron resources received for an account", () => {
    const data = mockAccountTronResources();
    const state = accountFamilyTronReducer(
      initialAccountFamilyTronState,
      accountDataReceived({
        kind: "tron:resources",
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

    expect(selectAccountTronResources({ accountFamilyTron: state }, accountUUID)).toEqual(data);
  });

  it("ignores data received for another kind", () => {
    const state = accountFamilyTronReducer(initialAccountFamilyTronState, {
      type: "accountData/received",
      payload: { kind: "staking", accountUUID, data: {} },
    });

    expect(state).toEqual({});
  });

  it.each(["__proto__", "constructor", "toString"])(
    "skips data keyed by the inherited key %s",
    key => {
      const state = accountFamilyTronReducer(initialAccountFamilyTronState, {
        type: "accountData/received",
        payload: {
          kind: "tron:resources",
          accountUUID: key,
          queryKey: "",
          data: mockAccountTronResources(),
          sourceId,
          readAt: 1,
          requestId: "req-1",
          append: false,
          revision: 1,
        },
      });

      expect(state).toEqual({});
      expect(Object.prototype).not.toHaveProperty("energy");
    },
  );

  it("returns undefined for an account without tron resources", () => {
    expect(
      selectAccountTronResources({ accountFamilyTron: initialAccountFamilyTronState }, accountUUID),
    ).toBeUndefined();
  });
});
