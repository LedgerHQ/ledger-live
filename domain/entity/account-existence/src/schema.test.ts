import { mockAddressAccountDescriptor } from "@domain/entity-account-descriptor/schema.mock";
import { computeAccountUUID } from "@domain/entity-account/schema.mock";
import {
  AccountExistenceSchema,
  AccountExistenceStateSchema,
  initialAccountExistenceState,
} from "./schema";
import { mockAccountExistence } from "./schema.mock";

describe("AccountExistenceSchema", () => {
  it("should accept a used account", () => {
    expect(AccountExistenceSchema.parse(mockAccountExistence())).toEqual({ used: true });
  });

  it("should accept an account never used", () => {
    expect(mockAccountExistence({ used: false })).toEqual({ used: false });
  });

  it("should reject an existence without used", () => {
    expect(AccountExistenceSchema.safeParse({}).success).toBe(false);
  });
});

describe("AccountExistenceStateSchema", () => {
  const accountUUID = computeAccountUUID(mockAddressAccountDescriptor());

  it("should accept an empty initial state", () => {
    expect(AccountExistenceStateSchema.parse(initialAccountExistenceState)).toEqual({});
  });

  it("should accept an entry keyed by an AccountUUID", () => {
    const stored = { [accountUUID]: { revision: 1, existence: mockAccountExistence() } };
    expect(AccountExistenceStateSchema.parse(stored)).toEqual(stored);
  });

  it("should reject a key that is not an AccountUUID", () => {
    expect(
      AccountExistenceStateSchema.safeParse({
        nope: { revision: 0, existence: mockAccountExistence() },
      }).success,
    ).toBe(false);
  });
});
