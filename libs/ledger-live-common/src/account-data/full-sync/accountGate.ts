import type { Account } from "@ledgerhq/types-live";
import type { AccountTarget } from "@domain/api-account-data";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { currencyIdFromNetwork } from "@domain/entity-network";
import { AccountGateResultSchema, type AccountGateResult } from "@domain/entity-account-gate";
import { loadAccountGateForFamily } from "../../coin-modules/registry";

const noGate: AccountGateResult = { gate: null };

/** The `accountGate` kind: only a family with a gate rule syncs, any other answers no gate. */
export async function toAccountGate(
  target: AccountTarget,
  sync: (target: AccountTarget) => Promise<Account>,
): Promise<AccountGateResult> {
  const { family } = getCryptoCurrencyById(currencyIdFromNetwork(target.descriptor.network));
  const familyAccountGate = await loadAccountGateForFamily(family);
  if (!familyAccountGate) return noGate;
  return AccountGateResultSchema.parse({ gate: familyAccountGate(await sync(target)) });
}
