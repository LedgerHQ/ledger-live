import { Secp256k1Signature } from "@cosmjs/crypto";
import type { AccountBridge, CurrencyBridge } from "@ledgerhq/types-live";
import { getCryptoCurrencyById } from "@ledgerhq/ledger-wallet-framework/currencies";
import type { GetAddressFn } from "@ledgerhq/ledger-wallet-framework/bridge/getAddressWrapper";
import type { SignerContext } from "@ledgerhq/ledger-wallet-framework/signer";
import { getCoinFrameworkAccountBridge } from "@ledgerhq/live-common/bridge/generic-coin-framework/accountBridge";
import { getCoinFrameworkCurrencyBridge } from "@ledgerhq/live-common/bridge/generic-coin-framework/currencyBridge";
import type { GenericTransaction } from "@ledgerhq/live-common/bridge/generic-coin-framework/types";
import { registerCoinModules } from "@ledgerhq/live-common/coin-modules/registry";
import { coinModuleLoaders } from "@ledgerhq/live-common/coin-modules/loaders";
import resolver from "@ledgerhq/coin-cosmos/hw-getAddress";
import type { CosmosSigner } from "@ledgerhq/coin-cosmos/types/signer";

registerCoinModules(coinModuleLoaders);

// Currencies exercised by the scenarios. Babylon (BABY) is x/epoching-wrapped;
// Cosmos Hub (ATOM) is the canonical, non-wrapped cosmos chain; Gonka (GNK)
// has no delegatable staking module (its validator set is PoC-driven).
export const babylon = getCryptoCurrencyById("babylon");
export const cosmos = getCryptoCurrencyById("cosmos");
export const gonka = getCryptoCurrencyById("gonka");

export interface CosmosBridges {
  currencyBridge: CurrencyBridge;
  accountBridge: AccountBridge<GenericTransaction>;
  getAddress: GetAddressFn;
}

/**
 * Parse a BIP32 path into the numeric-index array `CosmosSigner` expects: strips
 * the `'` hardening markers (the signer re-applies hardening on the first 3 segments).
 */
function toIndices(path: string): number[] {
  return path.split("/").map(p => parseInt(p.replace(/'/g, ""), 10));
}

type CosmosGenericSigner = {
  getAddress(path: string): Promise<{ address: string; publicKey: string }>;
  signTransaction(path: string, message: string): Promise<string>;
};

/**
 * Adapt the tester's legacy-shaped `CosmosSigner` (numeric path, DER signature) up
 * to the `getAddress`/`signTransaction` shape the generic framework's signer needs.
 *
 * Only the public key is read here (the address is derived elsewhere via the
 * top-level `getAddress`), so the hrp is a placeholder. `combine()` wants a hex
 * 64-byte (r‖s) signature + base64 pubkey, so both are re-encoded from the legacy
 * bridge's DER + raw form.
 */
function toGenericSigner(signer: CosmosSigner): CosmosGenericSigner {
  return {
    async getAddress(path) {
      const { compressed_pk } = await signer.getAddressAndPubKey(toIndices(path), "cosmos");
      return { address: "", publicKey: Buffer.from(compressed_pk).toString("base64") };
    },
    async signTransaction(path, message) {
      const { signable } = JSON.parse(message) as { signable: string };
      const { signature } = await signer.sign(toIndices(path), Buffer.from(signable, "base64"));
      if (!signature) {
        throw new Error("Cosmos tester signer returned no signature");
      }
      return Buffer.from(Secp256k1Signature.fromDer(signature).toFixedLength()).toString("hex");
    },
  };
}

export async function getBridges(signer: CosmosSigner): Promise<CosmosBridges> {
  const signerContext: SignerContext<CosmosSigner> = (_deviceId, fn) => fn(signer);
  const getAddress = resolver(signerContext);
  const genericSigner = toGenericSigner(signer);
  const context: SignerContext<CosmosGenericSigner> = (_deviceId, fn) => fn(genericSigner);
  const customSigner = { context, getAddress };

  return {
    currencyBridge: await getCoinFrameworkCurrencyBridge("cosmos", "local", customSigner),
    accountBridge: await getCoinFrameworkAccountBridge("cosmos", "local", customSigner),
    getAddress,
  };
}
