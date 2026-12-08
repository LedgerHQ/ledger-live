import { mockAddressAccountDescriptor } from "@domain/entity-account-descriptor/schema.mock";
import { CryptoOrTokenCurrencyIdSchema } from "@domain/entity-currency";
import { computeAccountUUID } from "@domain/entity-account/schema.mock";
import type { AccountGateState } from "./schema";
import { mockAccountGate, mockAssetGate } from "./schema.mock";

/** The mock address account, no gate, and its native ethereum asset, no gate. */
export function mockAccountGateState(overrides: AccountGateState = {}): AccountGateState {
  return {
    [computeAccountUUID(mockAddressAccountDescriptor())]: {
      account: { revision: 0, ...mockAccountGate() },
      assets: {
        [CryptoOrTokenCurrencyIdSchema.parse("ethereum")]: { revision: 0, ...mockAssetGate() },
      },
    },
    ...overrides,
  };
}
