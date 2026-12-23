// Goal of this file is to inject all necessary device/signer dependency to coin-modules

import algorandResolver from "@ledgerhq/coin-algorand/hw-getAddress";
import Algorand from "@ledgerhq/hw-app-algorand";
import Transport from "@ledgerhq/hw-transport";
import { CreateSigner, createResolver } from "../../bridge/setup";
import type { Resolver } from "../../hw/getAddress/types";

const createSigner: CreateSigner<Algorand> = (transport: Transport) => {
  return new Algorand(transport);
};

const resolver: Resolver = createResolver(createSigner, algorandResolver);

export { resolver };
