import { defer, from } from "rxjs";
import { map } from "rxjs/operators";
import { asDerivationMode } from "@ledgerhq/ledger-wallet-framework/derivation";
import { withDevice } from "@ledgerhq/live-common/hw/deviceAccess";
import getAddress from "@ledgerhq/live-common/hw/getAddress/index";
import { CASHADDR_GET_ADDRESS_PARAMS } from "@ledgerhq/live-common/families/bitcoin/logic";
import { CurrencyCommonOpts, currencyOpt, findCurrency } from "../../scan";

export type GetAddressJobOpts = CurrencyCommonOpts &
  Partial<{
    path?: string;
    cashaddr?: boolean;
    seedDerivationMode?: string;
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
      name: "cashaddr",
      type: Boolean,
      desc: "Bitcoin Cash: get the cashaddr format, as a Bitcoin Cash account receives",
    },
    {
      name: "seedDerivationMode",
      type: String,
      desc: "Seed identifier probe only: the derivation mode whose seed identifier --path is",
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

      return withDevice("")(t =>
        from(
          getAddress(t, {
            ...(arg.cashaddr && CASHADDR_GET_ADDRESS_PARAMS),
            ...(arg.seedDerivationMode !== undefined && {
              derivationMode: asDerivationMode(arg.seedDerivationMode),
            }),
            currency,
            path,
          }),
        ).pipe(map(result => JSON.stringify(result))),
      );
    }),
};
