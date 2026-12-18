import {
  createApi,
  fetchBaseQuery,
  type BaseQueryFn,
  type FetchArgs,
  type FetchBaseQueryError,
} from "@reduxjs/toolkit/query/react";
import { LW_ICONS_REDUCER_PATH } from "./constants";
import { LwIconsApiExtraSchema } from "./schema";
import type { LwIconsApiExtra } from "./types";

/**
 * Builds this service's slice of the thunk `extraArgument`. RTK leaves `extraArgument` untyped, so
 * this is the one compile- and runtime-checked entry point: `parse` fails fast at app init if the
 * lw-icons CDN URL is missing or empty.
 */
export function lwIconsApiExtra(extra: LwIconsApiExtra): LwIconsApiExtra {
  return LwIconsApiExtraSchema.parse(extra);
}

/** Extracts the {@link LwIconsApiExtra} from the `extraArgument` of the api. */
export function getLwIconsExtra(api: { extra: unknown }): LwIconsApiExtra {
  return api.extra as LwIconsApiExtra;
}

/** Reads the injected {@link LwIconsApiExtra} and delegates to {@link fetchBaseQuery}. */
const lwIconsBaseQuery: BaseQueryFn<string | FetchArgs, unknown, FetchBaseQueryError> = (
  args,
  api,
  extraOptions,
) => {
  const extra = getLwIconsExtra(api);
  return fetchBaseQuery({ baseUrl: extra.lwIconsCdnUrl })(args, api, extraOptions);
};

/**
 * Endpoint-less api of the lw-icons CDN (wallet icons and avatars). Register it in the store; use cases add endpoints and tags to this same
 * object — see {@link https://github.com/LedgerHQ/ledger-live/blob/develop/shared/api-services/README.md}.
 */
export const lwIconsApi = createApi({
  reducerPath: LW_ICONS_REDUCER_PATH,
  baseQuery: lwIconsBaseQuery,
  tagTypes: [],
  endpoints: () => ({}),
});

export type LwIconsApi = typeof lwIconsApi;
