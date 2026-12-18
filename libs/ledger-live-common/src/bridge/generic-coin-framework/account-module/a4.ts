import { sha256 } from "@noble/hashes/sha2";
import { defaultA4Profile, type A4Mode, type A4Options } from "@ledgerhq/account-module-framework";
import { resolveA4BaseUrl, toA4Network } from "../a4/client/utils";
import { resolveA4ChainConfig, type A4ChainResolution } from "../a4/config";

function modeOf({ read, register }: A4ChainResolution): A4Mode {
  if (read) return "enabled";
  return register ? "registerOnly" : "off";
}

/**
 * The account module's A4 options for a currency, from `config_generic_a4`: the mode is read again
 * on every refresh, so a network rolls back without a release.
 */
export function a4OptionsOf(currencyId: string): A4Options | undefined {
  const network = toA4Network(currencyId);
  if (network === null) return undefined;
  const { environment, maxDcRoamRetries } = resolveA4ChainConfig(network);
  return {
    baseUrl: resolveA4BaseUrl(environment),
    mode: () => modeOf(resolveA4ChainConfig(network)),
    profile: id => ({ ...defaultA4Profile(id), network }),
    // WebCrypto is missing on mobile.
    sha256: async data => sha256(data),
    maxDcRoamRetries,
  };
}
