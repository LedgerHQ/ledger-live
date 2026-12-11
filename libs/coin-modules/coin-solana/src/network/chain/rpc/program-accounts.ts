import type { KyInstance } from "ky";
import type { ChainAccount } from "..";

export type ProgramAccount = { pubkey: string; account: ChainAccount };

export type MemcmpFilter = { memcmp: { offset: number; bytes: string } };

type RawAccount = {
  pubkey: string;
  account: ChainAccount;
};

type V2Response =
  | {
      result: {
        accounts: RawAccount[];
        // absent on agave, null on Helius, a cursor while more pages remain
        paginationKey?: string | null;
      };
      error?: undefined;
    }
  | { result?: undefined; error: { code: number; message: string } };

// https://www.jsonrpc.org/specification#error_object
const METHOD_NOT_FOUND = -32601;

// Bounded because our ky instance has no timeout: an endpoint stuck on the same cursor
// would otherwise hang the sync forever. Raise it if a legitimate account ever hits it.
const MAX_PAGES = 100;

/**
 * Paginated read of the parsed accounts of a program.
 *
 * Helius deprioritizes large getProgramAccounts requests and wants the paginated
 * getProgramAccountsV2 instead, but V2 is a Helius extension rather than standard Solana
 * RPC: vanilla agave answers -32601, which covers devnet and testnet (public cluster
 * endpoints), the coin tester's local validator, and any provider we switch to through the
 * remotely configurable rpcUrl. So we try V2 and fall back to V1.
 * Kit has no method for V2, hence the raw JSON-RPC call.
 *
 * @see https://www.helius.dev/docs/api-reference/rpc/http/getprogramaccountsv2
 */
export const paginatedProgramAccounts = ({
  endpoint,
  http,
  logger,
  readAllAtOnce,
}: {
  endpoint: string;
  http: KyInstance;
  logger?: ((url: string, options: unknown) => void) | undefined;
  readAllAtOnce: (programId: string, filters: MemcmpFilter[]) => Promise<ProgramAccount[]>;
}) => ({
  getParsedProgramAccounts: async (
    programId: string,
    { filters }: { filters: MemcmpFilter[] },
  ): Promise<ProgramAccount[]> => {
    const accounts: ProgramAccount[] = [];
    let paginationKey: string | undefined;

    for (let page = 0; page < MAX_PAGES; page++) {
      const body = {
        jsonrpc: "2.0",
        id: 1,
        method: "getProgramAccountsV2",
        params: [
          programId,
          {
            encoding: "jsonParsed",
            // The Kit rpc reads at "confirmed"; keep the raw call consistent.
            commitment: "confirmed",
            limit: 1000, // Helius recommends 1000-5000; one page covers any real account
            filters,
            paginationKey, // dropped from the JSON while undefined
          },
        ],
      };
      // The Kit rpc requests are logged; mirror it here so this raw call still shows up in the
      // network log.
      logger?.(endpoint, { method: "POST", body: JSON.stringify(body) });

      const { result, error }: V2Response = await http.post(endpoint, { json: body }).json();

      if (error) {
        // No V2 here, and V1 returns the whole set in one call.
        if (error.code === METHOD_NOT_FOUND) return readAllAtOnce(programId, filters);
        throw new Error(error.message);
      }

      accounts.push(
        ...result.accounts.map(({ pubkey, account: { data, executable, lamports, owner } }) => ({
          pubkey,
          account: { data, executable, lamports, owner },
        })),
      );

      // Filtering can empty a page while more remain, so the cursor is the only
      // end-of-pagination signal.
      paginationKey = result.paginationKey ?? undefined;
      if (!paginationKey) return accounts;
    }

    // Never truncate silently: a partial stake list would under-report the balance.
    throw new Error(`getProgramAccountsV2 exceeded ${MAX_PAGES} pages`);
  },
});
