// Goal of this file is to inject all necessary device/signer dependency to coin-modules

import type { TezosSigner } from "./types";
import { signMessage } from "./hw-signMessage";
import tezosResolver from "./getAddress";
import Xtz, { Curve } from "@ledgerhq/hw-app-tezos";
import Transport from "@ledgerhq/hw-transport";
import { createMessageSigner, createResolver, CreateSigner } from "../../bridge/setup";
import type { LegacySeedHook } from "../../coin-modules/types";
import { Resolver } from "../../hw/getAddress/types";
import { curveFromAccountPath } from "./curve";

const createSigner: CreateSigner<TezosSigner> = (transport: Transport) => {
  const xtz = new Xtz(transport);

  return {
    getAddress: (
      path: string,
      options: {
        verify?: boolean;
        curve?: Curve;
        ins?: number;
      },
    ) => xtz.getAddress(path, options),
    signOperation: (
      path: string,
      rawTxHex: string,
      options: {
        curve?: Curve;
      },
    ) => xtz.signOperation(path, rawTxHex, options),
  };
};

const resolver: Resolver = createResolver(createSigner, tezosResolver);

const messageSigner = {
  signMessage: createMessageSigner(createSigner, signMessage),
};

const legacySeed: LegacySeedHook = { seedCurve: curveFromAccountPath };

export { messageSigner, resolver, legacySeed };
