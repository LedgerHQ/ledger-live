/**
 * With `COIN_TESTER_ACCOUNT_MODULE` set, the LiveConfig that lists `currencyId` for the account
 * module, so the scenario syncs, signs and broadcasts through it. Empty otherwise.
 */
export function accountModuleConfig(
  currencyId: string,
): Record<string, { type: "object"; default: { currencies: string[] } }> {
  if (!process.env.COIN_TESTER_ACCOUNT_MODULE) return {};
  return {
    config_generic_account_module: {
      type: "object",
      default: { currencies: [currencyId] },
    },
  };
}
