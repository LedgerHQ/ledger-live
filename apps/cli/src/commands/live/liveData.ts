import { reduce, mergeMap } from "rxjs/operators";
import fs from "fs";
import { currencyOpt, indexOpt, scan, schemeOpt } from "../../scan";
import type { ScanCommonOpts } from "../../scan";
import { toAccountRaw } from "@ledgerhq/live-common/account/serialization";
import { Account } from "@ledgerhq/types-live";
import { extractPersistedCALFromState, type PersistedCAL } from "@domain/api-currency-token";
import { calStore } from "../../live-common-setup";

export type LiveDataJobOpts = ScanCommonOpts &
  Partial<{
    appjson: string;
    add: boolean;
  }>;

export default {
  description: "utility for Ledger Live app.json file",
  args: [
    currencyOpt,
    schemeOpt,
    indexOpt,
    {
      name: "appjson",
      type: String,
      typeDesc: "filename",
      desc: "path to a live desktop app.json",
    },
    {
      name: "add",
      alias: "a",
      type: Boolean,
      desc: "add accounts to live data",
    },
  ],
  job: (opts: LiveDataJobOpts) =>
    scan(opts).pipe(
      reduce<Account, Account[]>((accounts, account) => accounts.concat(account), []),
      mergeMap(async accounts => {
        const appjsondata = opts.appjson
          ? JSON.parse(fs.readFileSync(opts.appjson, "utf-8"))
          : {
              data: {
                accounts: [],
              },
            };

        if (typeof appjsondata.data.accounts === "string") {
          throw new Error("encrypted ledger live data is not supported");
        }

        const existingIds = appjsondata.data.accounts.map(
          (a: { data: { id: string } }) => a.data.id,
        );
        const append = await Promise.all(
          accounts
            .filter(a => !existingIds.includes(a.id))
            .map(async account => ({
              data: await toAccountRaw(account),
              version: 1,
            })),
        );
        appjsondata.data.accounts = appjsondata.data.accounts.concat(append);

        const persistedTokens: PersistedCAL = extractPersistedCALFromState(calStore.getState());
        appjsondata.data.cryptoAssets = persistedTokens;

        if (opts.appjson) {
          fs.writeFileSync(opts.appjson, JSON.stringify(appjsondata), "utf-8");
          return append.length + " accounts added.";
        } else {
          return JSON.stringify(appjsondata);
        }
      }),
    ),
};
