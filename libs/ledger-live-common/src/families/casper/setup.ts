// Goal of this file is to inject all necessary device/signer dependency to coin-modules

import casperResolver from "@ledgerhq/coin-casper/signer";
import { signMessage } from "@ledgerhq/coin-casper/hw-signMessage";
import { createMessageSigner, createResolver } from "../../bridge/setup";
import { Resolver } from "../../hw/getAddress/types";
import { createDeviceSigner as createSigner } from "./deviceSigner";

const messageSigner = {
  signMessage: createMessageSigner(createSigner, signMessage),
};

const resolver: Resolver = createResolver(createSigner, casperResolver);

export { messageSigner, resolver };
