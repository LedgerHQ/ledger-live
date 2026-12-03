import type { Account } from "@ledgerhq/types-live";
import type { AccountTarget } from "@domain/api-account-data";
import { AccountGateStatusSchema, type AccountGateStatus } from "@domain/entity-account-status";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { currencyIdFromNetwork } from "@domain/entity-network";
import { loadAccountStatusForFamily } from "../../coin-modules/registry";

/** The `accountGate` kind: only a family with its own account status can gate, and only it syncs. */
export async function toAccountGate(
  target: AccountTarget,
  sync: (target: AccountTarget) => Promise<Account>,
): Promise<AccountGateStatus> {
  const { family } = getCryptoCurrencyById(currencyIdFromNetwork(target.descriptor.network));
  const familyAccountStatus = await loadAccountStatusForFamily(family);
  if (!familyAccountStatus) return { gate: null };
  return AccountGateStatusSchema.parse({ gate: familyAccountStatus(await sync(target)).gate });
}
