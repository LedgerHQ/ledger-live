import type { AccountDescriptor as ModuleAccountDescriptor } from "@ledgerhq/account-module-framework";

export type WalletAccountKey = {
  readonly key: string;
  readonly path: string;
};

export function toModuleAccountDescriptor(
  network: string,
  { key, path }: WalletAccountKey,
  { index = 0 }: { readonly index?: number } = {},
): ModuleAccountDescriptor {
  const derivationPath = path.replace(/^m\//, "").replace(/[hH]/g, "'");
  return { network, index, key, derivationPath };
}
