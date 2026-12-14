import type { z } from "zod";
import {
  DappProviders,
  LiveAppManifest,
  LiveAppManifestDapp,
  LiveAppManifestDappSchema,
} from "./types";

type DappNetworksByProvider = {
  [Dapp in LiveAppManifestDapp as Dapp["provider"]]: Dapp["networks"];
};

export function getDappNetworksForProvider<P extends DappProviders>(
  manifest: LiveAppManifest,
  provider: P,
): DappNetworksByProvider[P] | undefined {
  const dapp = manifest.dapp;
  return dapp?.provider === provider ? (dapp.networks as DappNetworksByProvider[P]) : undefined;
}

export function getDappNetworkChainId(
  manifest: LiveAppManifest,
  currencyId: string,
): number | undefined {
  return getDappNetworksForProvider(manifest, "evm")?.find(n => n.currency === currencyId)?.chainID;
}

function getDappProviderSchema(provider: DappProviders) {
  return LiveAppManifestDappSchema.options.find(option => option.shape.provider.value === provider);
}

export function getDappFieldSchema(provider: DappProviders, field: string): z.ZodType | undefined {
  const shape: Record<string, z.ZodType> | undefined = getDappProviderSchema(provider)?.shape;
  return shape?.[field];
}

export function getDappNetworkFieldSchema(
  provider: DappProviders,
  field: string,
): z.ZodType | undefined {
  const shape: Record<string, z.ZodType> | undefined =
    getDappProviderSchema(provider)?.shape.networks.element.shape;
  return shape?.[field];
}
