import { defer, from } from "rxjs";
import { map } from "rxjs/operators";
import {
  asDerivationMode,
  getCurveForLegacyDerivationMode,
} from "@ledgerhq/ledger-wallet-framework/derivation";
import { withDevice } from "@ledgerhq/live-common/hw/deviceAccess";
import getAddress from "@ledgerhq/live-common/hw/getAddress/index";
import { CurrencyCommonOpts, currencyOpt, findCurrency } from "../../scan";

export type GetAddressJobOpts = CurrencyCommonOpts &
  Partial<{
    path?: string;
    derivationMode?: string;
  }>;

export default {
  description: "Get an address with the device on specific derivations (advanced)",
  args: [
    currencyOpt,
    {
      name: "path",
      type: String,
      desc: "HDD derivation path",
    },
    {
      name: "derivationMode",
      type: String,
      desc: "derivationMode to use",
    },
  ],
  job: (arg: GetAddressJobOpts) =>
    defer(() => {
      const currency = findCurrency(arg.currency);
      if (!currency) {
        throw new Error("no currency provided");
      }

      const path = arg.path;
      if (!path) {
        throw new Error("--path is required");
      }

      const derivationMode = asDerivationMode(arg.derivationMode || "");
      const curve = getCurveForLegacyDerivationMode(currency, derivationMode);

      return withDevice("")(t =>
        from(
          getAddress(t, {
            currency,
            path,
            derivationMode,
            ...(curve && { curve }),
          }),
        ).pipe(map(result => JSON.stringify(result))),
      );
    }),
};
