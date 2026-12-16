// Goal of this file is to inject all necessary device/signer dependency to coin-modules

import { signMessage } from "./hw-signMessage";
import { createMessageSigner, createResolver } from "../../bridge/setup";
import { Resolver } from "../../hw/getAddress/types";
import { createDeviceSigner } from "./deviceSigner";
import casperResolver from "./getAddress";

const messageSigner = {
  signMessage: createMessageSigner(createDeviceSigner, signMessage),
};

const resolver: Resolver = createResolver(createDeviceSigner, casperResolver);

export { messageSigner, resolver };
