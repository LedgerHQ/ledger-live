import type { AccountUUID } from "@domain/entity-account";
import { AccountTronStateSchema, type AccountTronState } from "./schema";
import { mockTronAccountResources } from "./schema.mock";

export function mockAccountTronState(
  entries: Partial<Record<AccountUUID, ReturnType<typeof mockTronAccountResources>>> = {},
): AccountTronState {
  return AccountTronStateSchema.parse(entries);
}
