import MultiversX from "@ledgerhq/hw-app-multiversx";
import type Transport from "@ledgerhq/hw-transport";
import { CHAIN_ID } from "@ledgerhq/coin-multiversx/constants";
import multiversxResolver from "@ledgerhq/coin-multiversx/hw-getAddress";
import { extractTokenId } from "@ledgerhq/coin-multiversx/logic";
import type { MultiversXAddress, MultiversXSigner } from "@ledgerhq/coin-multiversx/signer";
import type { TokenCurrency } from "@domain/entity-currency-token";
import type { CoinFrameworkSigner } from "../../bridge/generic-coin-framework/types";
import { executeWithSigner, type CreateSigner } from "../../bridge/setup";

// The part of the options this signer reads, supplied by `bridge/api.ts:getDeviceSignOptions`.
type MultiversXDeviceSignOptions = {
  token?: Pick<TokenCurrency, "id" | "ticker" | "units" | "ledgerSignature">;
};

// The framework calls `getAddress` with an options object, which hw-app-multiversx reads as
// `boolDisplay`: the user would be asked to confirm the address in the middle of signing.
type MultiversXFrameworkSigner = Omit<MultiversXSigner, "getAddress"> & {
  getAddress(
    path: string,
    options?: boolean | { verify?: boolean; derivationMode?: string },
  ): Promise<MultiversXAddress>;
  signTransaction(
    path: string,
    unsignedTx: string,
    options?: MultiversXDeviceSignOptions,
  ): Promise<string>;
};

export const createSigner: CreateSigner<MultiversXFrameworkSigner> = (transport: Transport) => {
  const multiversx = new MultiversX(transport);

  return {
    getAddress: (path, options) => {
      const boolDisplay = typeof options === "boolean" ? options : !!options?.verify;
      return multiversx.getAddress(path, boolDisplay);
    },
    setAddress: (path, boolDisplay) => multiversx.setAddress(path, boolDisplay),
    sign: (path, message) => multiversx.sign(path, message),
    provideESDTInfo: (ticker, id, decimals, chainId, signature) => {
      return multiversx.provideESDTInfo(ticker, id, decimals, chainId, signature);
    },
    signTransaction: async (path, unsignedTx, options) => {
      await multiversx.setAddress(path);

      const token = options?.token;

      if (token) {
        await multiversx.provideESDTInfo(
          token.ticker,
          extractTokenId(token.id),
          token.units[0].magnitude,
          CHAIN_ID,
          token.ledgerSignature,
        );
      }

      return multiversx.signTransaction(path, unsignedTx);
    },
  };
};

const context = executeWithSigner(createSigner);

export default {
  context,
  getAddress: multiversxResolver(context),
} satisfies CoinFrameworkSigner<MultiversXFrameworkSigner>;
