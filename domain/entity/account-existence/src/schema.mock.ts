import { AccountExistenceSchema, type AccountExistence } from "./schema";

/** A used account unless overridden. */
export function mockAccountExistence(overrides: Partial<AccountExistence> = {}): AccountExistence {
  return AccountExistenceSchema.parse({ used: true, ...overrides });
}
