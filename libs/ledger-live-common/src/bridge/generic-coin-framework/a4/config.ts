import { z } from "zod";
import { logA4 } from "./log";
import { LiveConfig } from "@ledgerhq/live-config/LiveConfig";
import type { ConfigSchema } from "@ledgerhq/live-config/LiveConfig";

export type A4Environment = "stg" | "ppr" | "prd";

export type A4ChainEntry = {
  enabled?: boolean;
  registerOnly?: boolean;
  environment?: A4Environment;
  supportedTokens?: string[];
};

export type A4Config = {
  environment: A4Environment;
  maxDcRoamRetries: number;
  chains: Record<string, A4ChainEntry>;
};

export type A4ChainResolution = {
  read: boolean;
  register: boolean;
  environment: A4Environment;
  maxDcRoamRetries: number;
  supportedTokens: readonly string[];
};

const A4EnvironmentSchema = z.enum(["stg", "ppr", "prd"]).catch("prd");

const A4ChainEntrySchema = z.object({
  enabled: z.boolean().optional(),
  registerOnly: z.boolean().optional(),
  environment: A4EnvironmentSchema.optional(),
  supportedTokens: z.array(z.string()).optional(),
});

const A4ConfigSchema = z.object({
  environment: A4EnvironmentSchema.default("prd"),
  maxDcRoamRetries: z.number().int().min(0).catch(5).default(5),
  chains: z.record(z.string(), A4ChainEntrySchema).default({}),
});

// https://explorers.api.live.ledger.com/a4/networks
export const A4_SUPPORTED_NETWORKS: ReadonlyArray<string> = [
  "adi",
  "alpen",
  "alpen_testnet",
  "arbitrum",
  "arc",
  "avalanche_c_chain",
  "avalanche_c_chain_fuji",
  "base",
  "base_sepolia",
  "berachain",
  "bitcoin",
  "bitcoin_cash",
  "bitcoin_gold",
  "bitcoin_testnet",
  "bitcoin_testnet4",
  "bitlayer",
  "bittorrent",
  "bsc",
  "canton_network",
  "canton_network_devnet",
  "canton_network_testnet",
  "cardano",
  "cardano_testnet",
  "core",
  "cronos",
  "dash",
  "digibyte",
  "dogecoin",
  "ethereum",
  "ethereum_classic",
  "ethereum_hoodi",
  "ethereum_sepolia",
  "flare",
  "hedera",
  "hedera_testnet",
  "hyperevm",
  "linea",
  "linea_sepolia",
  "litecoin",
  "mantle",
  "mantle_sepolia",
  "monad",
  "monad_testnet",
  "optimism",
  "optimism_sepolia",
  "polygon",
  "ripple",
  "ripple_testnet",
  "robinhood",
  "rsk",
  "scroll",
  "sei_evm",
  "shape",
  "solana",
  "solana_devnet",
  "somnia",
  "sonic",
  "stellar",
  "stellar_testnet",
  "story",
  "sui",
  "syscoin",
  "tezos",
  "tezos_testnet",
  "tron",
  "tron_testnet",
  "unichain",
  "zero_gravity",
  "zksync",
];

const DEFAULT_A4_CONFIG: A4Config = {
  environment: "prd",
  maxDcRoamRetries: 5,
  chains: Object.fromEntries(
    A4_SUPPORTED_NETWORKS.map(id => [
      id,
      { enabled: false, registerOnly: false } satisfies A4ChainEntry,
    ]),
  ),
};

export const a4Config: ConfigSchema = {
  config_generic_a4: {
    type: "object",
    default: DEFAULT_A4_CONFIG,
  },
};

const A4_OFF: A4ChainResolution = Object.freeze({
  read: false,
  register: false,
  environment: "prd",
  maxDcRoamRetries: 5,
  supportedTokens: [],
});

let warnedConfigMissing = false;

export function resolveA4ChainConfig(network: string): A4ChainResolution {
  try {
    const raw = LiveConfig.getValueByKey("config_generic_a4");

    const parsed = A4ConfigSchema.safeParse(raw);
    if (!parsed.success) return A4_OFF;

    const { environment: globalEnv, maxDcRoamRetries, chains } = parsed.data;
    const entry = chains[network];

    if (!entry) return A4_OFF;

    const environment = entry.environment ?? globalEnv;

    const supportedTokens = entry.supportedTokens ?? [];

    if (entry.enabled) {
      return { read: true, register: true, environment, maxDcRoamRetries, supportedTokens };
    }
    if (entry.registerOnly) {
      return {
        read: false,
        register: true,
        environment,
        maxDcRoamRetries,
        supportedTokens,
      };
    }
    return A4_OFF;
  } catch {
    if (warnedConfigMissing) return A4_OFF;
    warnedConfigMissing = true;
    logA4({
      level: "warn",
      message: "config_generic_a4 not set in LiveConfig - A4 disabled",
      decision: "config_missing_disabled",
      chain: network,
    });
    return A4_OFF;
  }
}
