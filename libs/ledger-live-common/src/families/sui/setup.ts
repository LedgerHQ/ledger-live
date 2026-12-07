// Goal of this file is to inject all necessary device/signer dependency to coin-modules

import { SuiAccount, TransactionStatus, createBridges, type Transaction } from "@ledgerhq/coin-sui";
import Transport from "@ledgerhq/hw-transport";
import Sui from "@ledgerhq/hw-app-sui";
import type { Bridge } from "@ledgerhq/types-live";
import { type SuiSigner } from "@ledgerhq/coin-sui/types";
import { getAddress as suiResolver } from "@ledgerhq/coin-sui/signer/index";
import { CreateSigner, createResolver, executeWithSigner } from "../../bridge/setup";
import { Resolver } from "../../hw/getAddress/types";
import { suiContext } from "./context";

const createSigner: CreateSigner<SuiSigner> = (transport: Transport) => {
  return new Sui(transport, "default_sui_scramble_key");
};

const bridge: Bridge<Transaction, SuiAccount, TransactionStatus> = createBridges(
  executeWithSigner(createSigner),
  suiContext,
);

const resolver: Resolver = createResolver(createSigner, signerContext =>
  suiResolver(signerContext, suiContext.logger),
);

export { bridge, resolver };
export { resolveSuiTransport, setSuiTransport } from "./context";
