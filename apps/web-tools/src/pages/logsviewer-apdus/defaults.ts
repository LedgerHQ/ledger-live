import { CRYPTO_CURRENCIES_REGISTRY } from "@domain/entity-currency-crypto";
import { APDU_REGISTRY } from "./apduRegistry.gen";
import { createAppAliases } from "./apps";
import type { DecodeDeps } from "./types";

export const DEFAULT_DECODE_DEPS: DecodeDeps = {
  registry: APDU_REGISTRY,
  aliasApp: createAppAliases(
    Object.values(CRYPTO_CURRENCIES_REGISTRY),
    new Set(Object.keys(APDU_REGISTRY.apps)),
  ),
};
