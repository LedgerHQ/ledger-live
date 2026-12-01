import { registryABI } from "@celo/abis";
import { makeLRUCache, type CacheRes } from "@ledgerhq/live-network/cache";
import type { CeloCoinConfig } from "../config";
import { getNodeUri, getRegistryCacheTtlMs } from "../tuning";
import { getCeloClient } from "./client";

/** On-chain Registry contract address (constant on mainnet and all Celo testnets). */
const REGISTRY_ADDRESS = "0x000000000000000000000000000000000000ce10" as const;

export type RegistryContractName =
  | "LockedGold"
  | "Election"
  | "Accounts"
  | "GoldToken"
  | "StableToken"
  | "StableTokenEUR"
  | "StableTokenBRL";

type RegistryLookup = CacheRes<[CeloCoinConfig, RegistryContractName], `0x${string}`>;

const createRegistryLookup = (ttl: number): RegistryLookup =>
  makeLRUCache(
    (config: CeloCoinConfig, name: RegistryContractName): Promise<`0x${string}`> =>
      getCeloClient(config).readContract({
        address: REGISTRY_ADDRESS,
        abi: registryABI,
        functionName: "getAddressForString",
        args: [name],
      }),
    (config, name) => `${getNodeUri(config)}|${name}`,
    { ttl, max: 20 },
  );

// One cache at a time: a new TTL replaces it rather than adding another.
let registryLookup: { ttl: number; lookup: RegistryLookup } | undefined;

/**
 * Resolve a Celo system contract address from the on-chain Registry. Results are cached per node
 * for `node.registryCacheTtlMs`.
 */
export const getRegistryAddressFor = (
  config: CeloCoinConfig,
  name: RegistryContractName,
): Promise<`0x${string}`> => {
  const ttl = getRegistryCacheTtlMs(config);
  if (registryLookup?.ttl !== ttl) registryLookup = { ttl, lookup: createRegistryLookup(ttl) };
  return registryLookup.lookup(config, name);
};
