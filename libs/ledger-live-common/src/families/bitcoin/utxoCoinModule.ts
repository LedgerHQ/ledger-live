import { createApi } from "@ledgerhq/coin-bitcoin-utxo/api";

/**
 * The UTXO coin module of the bitcoin family, which the account module drives for an account keyed
 * on an extended public key. One instance serves every bitcoin-family currency: it reads the
 * network from its config.
 */
export const createUtxoCoinModule = (): ReturnType<typeof createApi> => createApi();
