import { from, map } from "rxjs";
import { AccountDescriptorSchema } from "@domain/entity-account-descriptor";
import { asDerivationMode } from "@ledgerhq/ledger-wallet-framework/derivation";
import { fromDescriptorPath } from "@domain/entity-derivation-path";
import type { Resolver } from "../../hw/getAddress/types";
import type { DeriveAccountDescriptor } from "../../coin-modules/types";

/** The legacy scan reads one key per account, at the account path; its sync takes it as the xpub. */
export const createDeriveAccountDescriptor =
  (resolver: Resolver): DeriveAccountDescriptor =>
  (runOnTransport, currency, candidate) =>
    runOnTransport(transport =>
      from(
        resolver(transport, {
          currency,
          path: fromDescriptorPath(candidate.accountPath),
          derivationMode: asDerivationMode(candidate.legacyDerivationMode),
        }),
      ),
    ).pipe(
      map(({ publicKey }) =>
        AccountDescriptorSchema.parse({
          purpose: "account",
          version: "2",
          type: "utxo",
          network: candidate.network,
          key: publicKey,
          path: candidate.accountPath,
        }),
      ),
    );
