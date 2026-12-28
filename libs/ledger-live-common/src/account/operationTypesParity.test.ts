import type { OperationType } from "@ledgerhq/types-live";
import { OPERATION_TYPES } from "@domain/entity-account-operation";

type SchemaOperationType = (typeof OPERATION_TYPES)[number];
type IsEqual<A, B> = [A] extends [B] ? ([B] extends [A] ? true : false) : false;

// Fails the typecheck when either list gets a type the other does not have.
const inSync: IsEqual<SchemaOperationType, OperationType> = true;

describe("OPERATION_TYPES", () => {
  it("should be in sync with OperationType of @ledgerhq/types-live", () => {
    expect(inSync).toBe(true);
  });
});
