import { AccountReceiveSchema, type AccountReceive } from "@domain/entity-account-receive";
import type { DerivedAddress } from "@ledgerhq/account-module-framework";

function normalizeDerivationPath(path: string): string {
  const withPrefix = path.startsWith("m/") ? path : `m/${path}`;
  return withPrefix.replace(/['H]/g, "h");
}

/** Maps `AccountModuleApi.getFreshAddress` (plus optional shielded address) to `@domain/entity-account-receive`. */
export function toAccountReceive(fresh: DerivedAddress, shielded?: DerivedAddress): AccountReceive {
  const path = fresh.derivationPath ? normalizeDerivationPath(fresh.derivationPath) : undefined;
  const shieldedPath = shielded?.derivationPath
    ? normalizeDerivationPath(shielded.derivationPath)
    : undefined;
  return AccountReceiveSchema.parse({
    address: fresh.address,
    ...(path
      ? {
          verification: {
            type: "address" as const,
            path,
            address: fresh.address,
          },
        }
      : {}),
    ...(shielded
      ? {
          shielded: {
            address: shielded.address,
            ...(shieldedPath
              ? {
                  verification: {
                    type: "shieldedAddress" as const,
                    path: shieldedPath,
                    address: shielded.address,
                  },
                }
              : {}),
          },
        }
      : {}),
  });
}
