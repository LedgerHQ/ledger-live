import { mockAddressAccountDescriptor } from "@domain/entity-account-descriptor/schema.mock";
import { computeAccountUUID } from "@domain/entity-account/schema.mock";
import type { AccountExistenceState } from "./schema";
import { mockAccountExistence } from "./schema.mock";

/** The mock address account, used. */
export function mockAccountExistenceState(
  overrides: AccountExistenceState = {},
): AccountExistenceState {
  return {
    [computeAccountUUID(mockAddressAccountDescriptor())]: {
      revision: 0,
      existence: mockAccountExistence(),
    },
    ...overrides,
  };
}
