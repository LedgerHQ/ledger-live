// Goal of this file is to inject all necessary device/signer dependency to coin-modules

import invariant from "invariant";
import type { DeviceManagementKit } from "@ledgerhq/device-management-kit";
import { DmkSignerZcash } from "@ledgerhq/live-signer-zcash";
import { createBridges } from "@ledgerhq/coin-zcash/bridge";
import zcashAddressResolver from "@ledgerhq/coin-zcash/signer/getAddress";
import type { BitcoinSigner as ZcashSigner } from "@ledgerhq/coin-zcash/types/signer";
import type {
  Transaction as ZcashTransaction,
  TransactionStatus as ZcashTransactionStatus,
  ZcashAccount,
} from "@ledgerhq/coin-zcash/types/bridge";
import type { ZcashCoinConfig } from "@ledgerhq/coin-zcash/config";
import type Transport from "@ledgerhq/hw-transport";
import type { Bridge } from "@ledgerhq/types-live";
import { createResolver, executeWithSigner, type CreateSigner } from "../../bridge/setup";
import { buildContext } from "../../bridge/generic-coin-framework/api/context";
import { isZcashShieldedEnabled, isZcashShieldedSendEnabled } from "../../bridge/zcashRouting";
import { createDeriveAccountDescriptor } from "./deriveAccountDescriptor";

type TransportWithDmk = Transport &
  Partial<{
    dmk: DeviceManagementKit;
    sessionId: string;
  }>;

const createSigner: CreateSigner<ZcashSigner> = (transport: TransportWithDmk) => {
  invariant(transport.dmk, "zcash: transport.dmk is missing");
  invariant(transport.sessionId, "zcash: transport.sessionId is missing");
  return new DmkSignerZcash(transport.dmk, transport.sessionId);
};

const signerContext = executeWithSigner(createSigner);

const bridge: Bridge<ZcashTransaction, ZcashAccount, ZcashTransactionStatus> = createBridges(
  signerContext,
  buildContext<ZcashCoinConfig>("zcash"),
  { isShieldedEnabled: isZcashShieldedEnabled, isShieldedSendEnabled: isZcashShieldedSendEnabled },
);

const resolver = createResolver(createSigner, zcashAddressResolver);

// No `messageSigner`: the Zcash DMK signer kit does not expose message
// signing (see @ledgerhq/coin-zcash/types/signer BitcoinSigner surface).
const deriveAccountDescriptor = createDeriveAccountDescriptor(resolver, createSigner);

export { bridge, resolver, signerContext, deriveAccountDescriptor };

// Re-exported so the host apps can mirror the `zcashShielded` feature flag (via
// `useFeature` → `setZcashShieldedEnabled`) from the same setup module they
// already import. The bridge reads that mirror to decide whether it runs the
// shielded engine or stays transparent-only -- see `bridge/zcashRouting.ts`.
export { setZcashShieldedEnabled } from "../../bridge/zcashRouting";
