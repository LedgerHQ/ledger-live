// Goal of this file is to inject all necessary device/signer dependency to coin-modules

import Transport from "@ledgerhq/hw-transport";
import { SolanaSigner } from "@ledgerhq/coin-solana/signer";
import solanaResolver from "@ledgerhq/coin-solana/hw-getAddress";
import { createMessageSigner, createResolver } from "../../bridge/setup";
import type { Resolver } from "../../hw/getAddress/types";
import { signMessage } from "@ledgerhq/coin-solana/hw-signMessage";
import type { SolanaCoinConfig } from "@ledgerhq/coin-solana/config";
import { buildContext } from "../../bridge/generic-coin-framework/api/context";
import { DmkSignerSol } from "@ledgerhq/live-signer-solana";
import { DmkTransportRequired } from "../../errors";
import { isDmkTransport } from "../../hw/dmkUtils";

let _solanaTxcFFEnabled: boolean = true;

export function setSolanaTxcEnabled(enabled: boolean): void {
  _solanaTxcFFEnabled = enabled;
}

export function getSolanaSignerInstance(transport: Transport): SolanaSigner {
  if (!isDmkTransport(transport)) {
    throw new DmkTransportRequired();
  }

  return new DmkSignerSol(transport.dmk, transport.sessionId, {
    transactionChecks: !_solanaTxcFFEnabled,
  });
}

// No `bridge` export: the generic coin framework builds it from the Coin Module API.
const messageSigner = {
  signMessage: createMessageSigner(getSolanaSignerInstance, signerContext =>
    signMessage(signerContext, currencyId => buildContext<SolanaCoinConfig>(currencyId)),
  ),
};

const resolver: Resolver = createResolver(getSolanaSignerInstance, solanaResolver);

export { messageSigner, resolver };
