import { createApi, fakeBaseQuery } from "@reduxjs/toolkit/query/react";
import { ALEO_VALIDATORS_CACHE_MINUTES } from "@ledgerhq/coin-aleo/constants";
import { getCurrencyConfiguration } from "../../../config/index";
import type { AleoCoinConfig, AleoValidator } from "../types";

export const aleoApi = createApi({
  reducerPath: "aleoApi",
  baseQuery: fakeBaseQuery<Error>(),
  endpoints: build => ({
    getLastBlockHeight: build.query<number, string>({
      queryFn: async currencyId => {
        try {
          const config = getCurrencyConfiguration<AleoCoinConfig>(currencyId);
          // Loaded on first query: coin-aleo's logic index is too heavy to load with the app's store.
          const { lastBlock } = await import("@ledgerhq/coin-aleo/logic");
          const { height } = await lastBlock(config);
          return { data: height };
        } catch (error) {
          return { error: error instanceof Error ? error : new Error(String(error)) };
        }
      },
      keepUnusedDataFor: 0,
    }),
    getValidators: build.query<AleoValidator[], string>({
      queryFn: async currencyId => {
        try {
          const config = getCurrencyConfiguration<AleoCoinConfig>(currencyId);
          const { getValidators } = await import("@ledgerhq/coin-aleo/logic");
          return { data: await getValidators(config) };
        } catch (error) {
          return { error: error instanceof Error ? error : new Error(String(error)) };
        }
      },
      keepUnusedDataFor: ALEO_VALIDATORS_CACHE_MINUTES * 60,
    }),
  }),
});

export const { useGetLastBlockHeightQuery, useGetValidatorsQuery } = aleoApi;
