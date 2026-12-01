import { z } from "zod";
import {
  CRYPTO_CURRENCIES_IDS,
  CRYPTO_CURRENCIES_REGISTRY,
  CryptoCurrencyIdSchema,
  type CryptoCurrencyId,
} from "@domain/entity-currency-crypto";
import { UnknownNetworkError } from "./errors";

/** The CAL network id: `bitcoin`, `bitcoin_testnet`, `ethereum_sepolia`. Not a {@link CryptoCurrencyId}. */
export const NetworkIdSchema = z
  .string()
  .min(1)
  .regex(/^[^\s:]+$/, "Network id must not contain ':' or whitespace")
  .brand<"NetworkId">();

export type NetworkId = z.infer<typeof NetworkIdSchema>;

/** A network id; throws UnknownNetworkError for an empty or malformed id. */
export function toNetworkId(id: string): NetworkId {
  const parsed = NetworkIdSchema.safeParse(id);
  if (!parsed.success) throw new UnknownNetworkError(`Unknown network "${id}"`);
  return parsed.data;
}

const KNOWN_NETWORKS: ReadonlySet<string> = new Set(CRYPTO_CURRENCIES_IDS);

function assertKnownNetwork(id: string): void {
  if (!KNOWN_NETWORKS.has(id)) throw new UnknownNetworkError(`Unknown network "${id}"`);
}

/**
 * Bridge from a network id to its currency id (the same string for now).
 *
 * @deprecated The network → currency link is too weak for product logic (token-ness,
 * family, receive UI, …). Prefer the asset id / `parentCurrencyId`, or account data.
 * Keep only for legacy reconciliation at the edges — see the package README.
 */
export function currencyIdFromNetwork(network: NetworkId): CryptoCurrencyId {
  assertKnownNetwork(network);
  return CryptoCurrencyIdSchema.parse(network);
}

/** Bridge from a known currency id to its network id (legacy / CAL currency → descriptor). */
export function networkFromCurrencyId(currencyId: CryptoCurrencyId): NetworkId {
  assertKnownNetwork(currencyId);
  return NetworkIdSchema.parse(currencyId);
}

const evmNetworks = new Set(
  Object.values(CRYPTO_CURRENCIES_REGISTRY)
    .filter(currency => currency.family === "evm")
    .map(currency => networkFromCurrencyId(currency.id)),
);

export function isEvmNetwork(network: NetworkId): boolean {
  return evmNetworks.has(network);
}
