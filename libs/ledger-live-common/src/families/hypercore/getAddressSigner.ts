import { DmkSignerEth, type EvmSigner } from "@ledgerhq/live-signer-evm";
import type { CreateSigner } from "../../bridge/setup";
import { DmkTransportRequired } from "../../errors";
import { isDmkTransport } from "../../hw/dmkUtils";

// Eth device signer, getAddress only — HyperCore derives an eth-format address and never signs.
export const createGetAddressSigner: CreateSigner<Pick<EvmSigner, "getAddress">> = transport => {
  if (!isDmkTransport(transport)) {
    throw new DmkTransportRequired();
  }

  return new DmkSignerEth(transport.dmk, transport.sessionId);
};
