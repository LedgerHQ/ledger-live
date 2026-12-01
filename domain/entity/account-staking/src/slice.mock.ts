import type { AccountUUID } from "@domain/entity-account";
import { AccountStakingStateSchema, type AccountStakingState } from "./schema";
import { mockAccountStaking } from "./schema.mock";

export function mockAccountStakingState(
  entries: Partial<Record<AccountUUID, ReturnType<typeof mockAccountStaking>>> = {},
): AccountStakingState {
  return AccountStakingStateSchema.parse(entries);
}
