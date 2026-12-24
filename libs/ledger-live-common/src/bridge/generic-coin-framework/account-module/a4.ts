import { sha256 } from "@noble/hashes/sha2.js";
import { defaultA4Profile, type A4Mode, type A4Options } from "@ledgerhq/account-module-framework";
import { resolveA4BaseUrl, toA4Network } from "../a4/client/utils";
import { A4_SUPPORTED_NETWORKS, resolveA4ChainConfig, type A4ChainResolution } from "../a4/config";

const REQUEST_TIMEOUT_MS = 10_000;

function modeOf({ read, register }: A4ChainResolution): A4Mode {
  if (read) return "enabled";
  return register ? "registerOnly" : "off";
}

/** Read from the remote config at each refresh: a change applies without a restart. */
export function a4OptionsOf(currencyId: string): A4Options | undefined {
  const network = toA4Network(currencyId);
  if (network === null) return undefined;
  return {
    get baseUrl() {
      return resolveA4BaseUrl(resolveA4ChainConfig(network).environment);
    },
    get maxDcRoamRetries() {
      return resolveA4ChainConfig(network).maxDcRoamRetries;
    },
    mode: () => modeOf(resolveA4ChainConfig(network)),
    profile: accountNetwork => ({ ...defaultA4Profile(accountNetwork), network }),
    networks: async () => A4_SUPPORTED_NETWORKS,
    sha256: async data => sha256(data),
    timeoutMs: REQUEST_TIMEOUT_MS,
  };
}
