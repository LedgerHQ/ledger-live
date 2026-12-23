// Goal of this file is to inject all necessary device/signer dependency to coin-modules

import evmResolver from "./getAddress";
import { prepareBinaryMessageToSign, prepareMessageToSign, signMessage } from "./signerMessage";
import { CreateSigner, createMessageSigner, createResolver } from "../../bridge/setup";
import { Resolver } from "../../hw/getAddress/types";
import Transport from "@ledgerhq/hw-transport";
import { type EvmSigner, DmkSignerEth } from "@ledgerhq/live-signer-evm";
import { DmkTransportRequired } from "../../errors";
import { isDmkTransport } from "../../hw/dmkUtils";

const createSigner: CreateSigner<EvmSigner> = (transport: Transport) => {
  if (!isDmkTransport(transport)) {
    throw new DmkTransportRequired();
  }

  return new DmkSignerEth(transport.dmk, transport.sessionId);
};

const messageSigner = {
  prepareMessageToSign,
  prepareBinaryMessageToSign,
  signMessage: createMessageSigner(createSigner, signMessage),
};

const resolver: Resolver = createResolver(createSigner, evmResolver);

export { resolver, messageSigner };
