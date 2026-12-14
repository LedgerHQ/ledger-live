// Goal of this file is to inject all necessary device/signer dependency to coin-modules

import { createBridges } from "@ledgerhq/coin-celo/bridge";
import CeloResolver from "@ledgerhq/coin-celo/hw-getAddress";
import Transport from "@ledgerhq/hw-transport";
import type { Bridge } from "@ledgerhq/types-live";
import { LegacySignerCelo } from "@ledgerhq/live-signer-celo";
import { CreateSigner, createResolver, executeWithSigner } from "../../bridge/setup";
import type { Resolver } from "../../hw/getAddress/types";
import { Transaction, CeloAccount } from "./types";
import { CeloSigner } from "@ledgerhq/coin-celo/signer";
import type { CeloCoinConfig } from "@ledgerhq/coin-celo/config";
import { buildContext } from "../../bridge/generic-coin-framework/api/context";

const createSigner: CreateSigner<CeloSigner> = (transport: Transport) =>
  new LegacySignerCelo(transport);

const context = buildContext<CeloCoinConfig>("celo");

const bridge: Bridge<Transaction, CeloAccount> = createBridges(
  executeWithSigner(createSigner),
  context,
);

const resolver: Resolver = createResolver(createSigner, signerContext =>
  CeloResolver(signerContext, context),
);

export { bridge, resolver };
