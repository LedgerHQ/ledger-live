import type { AccountDescriptor as ModuleAccountDescriptor } from "@ledgerhq/account-module-framework";

export type WalletDescriptorEdge = {
  readonly key: string;
  readonly path: string;
};

/**
 * Maps an edge descriptor (`{ key, path }`, kept at the edges of `account-models`) to the
 * `account-module-framework` descriptor shape (`derivationPath` in BIP32 apostrophe form).
 */
export function toModuleAccountDescriptor(
  currencyId: string,
  descriptor: WalletDescriptorEdge,
  options?: { derivationMode?: string; index?: number },
): ModuleAccountDescriptor {
  const derivationPath = descriptor.path.replace(/^m\//, "").replace(/[hH]/g, "'");
  return {
    currencyId,
    derivationMode: options?.derivationMode ?? "",
    index: options?.index ?? 0,
    key: descriptor.key,
    derivationPath,
  };
}
