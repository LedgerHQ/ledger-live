// Goal of this file is to inject all necessary device/signer dependency to coin-modules

import { createBridges } from "@ledgerhq/coin-ton/bridge/js";
import tonResolver from "@ledgerhq/coin-ton/hw-getAddress";
import { signMessage } from "@ledgerhq/coin-ton/hw-signMessage";
import type { TonCoinConfig } from "@ledgerhq/coin-ton/config";
import { TonSigner } from "@ledgerhq/coin-ton/signer";
import { TonAccount, Transaction } from "@ledgerhq/coin-ton/types";
import Transport from "@ledgerhq/hw-transport";
import type { Bridge } from "@ledgerhq/types-live";
import { TonTransport as Ton } from "@ton-community/ton-ledger";
import {
  CreateSigner,
  createMessageSigner,
  createResolver,
  executeWithSigner,
} from "../../bridge/setup";
import { buildContext } from "../../bridge/generic-coin-framework/api/context";
import type { Resolver } from "../../hw/getAddress/types";

const createSigner: CreateSigner<TonSigner> = (transport: Transport) => new Ton(transport);

const bridge: Bridge<Transaction, TonAccount> = createBridges(
  executeWithSigner(createSigner),
  buildContext<TonCoinConfig>("ton"),
);

const messageSigner = {
  signMessage: createMessageSigner(createSigner, signMessage),
};

const resolver: Resolver = createResolver(createSigner, tonResolver);

export { bridge, messageSigner, resolver };
