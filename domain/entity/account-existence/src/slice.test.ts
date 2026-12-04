import { AccountDataSourceIdSchema, accountDataReceived } from "@domain/entity-account-data";
import { mockAddressAccountDescriptor } from "@domain/entity-account-descriptor/schema.mock";
import { computeAccountUUID } from "@domain/entity-account/schema.mock";
import {
  initialAccountExistenceState,
  type AccountExistence,
  type AccountExistenceState,
} from "./schema";
import { mockAccountExistence } from "./schema.mock";
import { mockAccountExistenceState } from "./slice.mock";
import reducer, { accountExistenceSlice, selectAccountExistence } from "./slice";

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
const used = mockAccountExistence();
const unused = mockAccountExistence({ used: false });

const reduce = (...actions: Parameters<typeof accountExistenceSlice.reducer>[1][]) =>
  actions.reduce<AccountExistenceState>(
    accountExistenceSlice.reducer,
    initialAccountExistenceState,
  );

const common = { queryKey: "", requestId: "r", sourceId, append: false, readAt: 0 };

const read = (existence: AccountExistence, { uuid = accountUUID, revision = 0 } = {}) =>
  accountDataReceived({
    ...common,
    kind: "accountExistence",
    accountUUID: uuid,
    data: existence,
    revision,
  });

describe("accountExistenceSlice", () => {
  it("should start from the initial state", () => {
    expect(reducer(undefined, { type: "" })).toEqual(initialAccountExistenceState);
  });

  it("should store the existence of the account", () => {
    expect(reduce(read(used))[accountUUID]).toEqual({ revision: 0, existence: used });
  });

  it("should replace the existence once the account is used", () => {
    expect(reduce(read(unused), read(used, { revision: 1 }))[accountUUID]?.existence).toEqual(used);
  });

  it("should keep the newer existence when an older answer arrives", () => {
    const state = reduce(read(used, { revision: 2 }), read(unused, { revision: 1 }));
    expect(state[accountUUID]).toEqual({ revision: 2, existence: used });
  });

  it("should leave the other account unchanged when one account is updated", () => {
    expect(
      reduce(read(unused, { uuid: otherAccountUUID }), read(used))[otherAccountUUID]?.existence,
    ).toEqual(unused);
  });

  it.each(["__proto__", "constructor", "toString"])(
    "should skip an answer keyed by the inherited key %s",
    key => {
      const state = reducer(initialAccountExistenceState, {
        type: "accountData/received",
        payload: { ...common, kind: "accountExistence", accountUUID: key, data: used, revision: 0 },
      });
      expect(state).toEqual({});
      expect(Object.prototype).not.toHaveProperty("existence");
    },
  );

  it("should keep the stored existence when another kind is received", () => {
    const state = reduce(
      read(used),
      accountDataReceived({
        ...common,
        kind: "staking",
        accountUUID,
        data: { staked: "1" },
        revision: 0,
      }),
    );
    expect(state[accountUUID]?.existence).toEqual(used);
  });
});

describe("selectAccountExistence", () => {
  const rootState = { accountExistence: mockAccountExistenceState() };

  it("should return the stored existence of the account", () => {
    expect(selectAccountExistence(rootState, accountUUID)).toEqual(mockAccountExistence());
  });

  it("should return undefined when the account has no stored existence", () => {
    expect(selectAccountExistence(rootState, otherAccountUUID)).toBeUndefined();
  });
});
