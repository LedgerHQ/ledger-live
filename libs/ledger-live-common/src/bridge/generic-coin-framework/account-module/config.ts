import type { CryptoCurrency } from "@domain/entity-currency-crypto";
import { LiveConfig, type ConfigSchema } from "@ledgerhq/live-config/LiveConfig";
import { z } from "zod";

const CONFIG_KEY = "config_generic_account_module";

/**
 * The families whose currencies can leave their legacy bridge one by one for the generic bridge,
 * where the account module serves accounts keyed on an extended public key.
 */
const FAMILIES_ROUTED_BY_CURRENCY = new Set(["bitcoin"]);

const AccountModuleConfigSchema = z.object({ currencies: z.array(z.string()) });

export const accountModuleConfig: ConfigSchema = {
  [CONFIG_KEY]: {
    type: "object",
    default: { currencies: [] },
  },
};

/**
 * Whether a currency is listed in the account module configuration. A listed currency of a
 * generic-bridge family syncs, signs and broadcasts through the account module.
 */
export function isListedAccountModuleCurrency(currency: CryptoCurrency): boolean {
  let raw: unknown;
  try {
    raw = LiveConfig.getValueByKey(CONFIG_KEY);
  } catch {
    return false;
  }
  const parsed = AccountModuleConfigSchema.safeParse(raw);
  return parsed.success && parsed.data.currencies.includes(currency.id);
}

/**
 * Whether a currency of a family that otherwise stays on its legacy bridge goes through the generic
 * bridge. Read on every call, but a bridge already built stays cached until `clearBridgeCache`.
 */
export function isAccountModuleCurrency(currency: CryptoCurrency): boolean {
  return (
    FAMILIES_ROUTED_BY_CURRENCY.has(currency.family) && isListedAccountModuleCurrency(currency)
  );
}
