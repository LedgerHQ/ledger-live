// Goal of this file is to inject all necessary device/signer dependency to coin-modules

import cosmosCoinConfig, { CosmosCoinConfig } from "@ledgerhq/coin-cosmos/config";
import cosmosResolver from "@ledgerhq/coin-cosmos/hw-getAddress";
import { CosmosSigner } from "@ledgerhq/coin-cosmos/types/signer";
import Transport from "@ledgerhq/hw-transport";
import { DmkSignerCosmos, LegacySignerCosmos } from "@ledgerhq/live-signer-cosmos";
import { CreateSigner, createResolver } from "../../bridge/setup";
import { getCurrencyConfiguration } from "../../config";
import { Resolver } from "../../hw/getAddress/types";
import { isDmkTransport } from "../../hw/dmkUtils";

let _cosmosLdmkFFEnabled: boolean = false;

export const setCosmosLdmkEnabled = (enabled: boolean): void => {
  _cosmosLdmkFFEnabled = enabled;
};

export const createSigner: CreateSigner<CosmosSigner> = (transport: Transport) => {
  if (isDmkTransport(transport) && _cosmosLdmkFFEnabled) {
    return new DmkSignerCosmos(transport.dmk, transport.sessionId);
  }
  return new LegacySignerCosmos(transport);
};

const getCurrencyConfig = (currencyId?: string) => {
  if (!currencyId) {
    throw new Error("No currency provided");
  }
  return getCurrencyConfiguration<CosmosCoinConfig>(currencyId);
};

// `cryptoFactory` falls back to hardcoded chain params while this config is not installed.
cosmosCoinConfig.setCoinConfig(getCurrencyConfig);

const resolver: Resolver = createResolver(createSigner, cosmosResolver);

export { resolver };
