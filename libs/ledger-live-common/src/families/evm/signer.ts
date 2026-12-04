import { filter, firstValueFrom } from "rxjs";
import {
  DmkSignerEth,
  type EvmAddress,
  type EvmSignature,
  type EvmSigner,
} from "@ledgerhq/live-signer-evm";
import Transport from "@ledgerhq/hw-transport";
import { Signature } from "ethers";
import type { DomainServiceResolution } from "@ledgerhq/types-live";
import resolver from "./getAddress";
import { CreateSigner, executeWithSigner } from "../../bridge/setup";
import type { CoinFrameworkSigner } from "../../bridge/generic-coin-framework/types";
import { DmkTransportRequired } from "../../errors";
import { isDmkTransport } from "../../hw/dmkUtils";

export type Signer = {
  getAddress: (
    path: string,
    options?: boolean | { verify?: boolean; derivationMode?: string },
    boolChaincode?: boolean,
    chainId?: string,
  ) => Promise<EvmAddress>;
  signTransaction: (path: string, tx: string, domain?: DomainServiceResolution) => Promise<string>;
};

const createLiveSigner: CreateSigner<EvmSigner> = (transport: Transport) => {
  if (!isDmkTransport(transport)) {
    throw new DmkTransportRequired();
  }

  return new DmkSignerEth(transport.dmk, transport.sessionId);
};

export const createSigner: CreateSigner<Signer> = (transport: Transport) => {
  const signer = createLiveSigner(transport);

  return {
    getAddress: async (
      path: string,
      options?: boolean | { verify?: boolean; derivationMode?: string },
      boolChaincode?: boolean,
      chainId?: string,
    ) => {
      const display = typeof options === "boolean" ? options : Boolean(options?.verify);
      return boolChaincode === undefined && chainId === undefined
        ? signer.getAddress(path, display)
        : signer.getAddress(path, display, boolChaincode, chainId);
    },
    signTransaction: async (path, tx) => {
      const observable = signer.signTransaction(path, tx.substring(2));
      const event = observable.pipe(
        filter((event): event is { type: "signer.evm.signed"; value: EvmSignature } => {
          return event.type === "signer.evm.signed";
        }),
      );
      const { value } = await firstValueFrom(event);

      return Signature.from({
        r: "0x" + value.r,
        s: "0x" + value.s,
        v: typeof value.v === "number" ? value.v : parseInt(value.v, 16),
      }).serialized;
    },
  };
};

const context = executeWithSigner(createSigner);

export default {
  context,
  getAddress: resolver(context),
} satisfies CoinFrameworkSigner;
