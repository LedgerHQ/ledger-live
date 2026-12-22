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

/** Builds this service's slice of the thunk `extraArgument`. */
export function lwIconsApiExtra(config: LwIconsApiExtra): LwIconsApiExtra {
  return LwIconsApiExtraSchema.parse(config);
}

/**
 * Reads the injected {@link LwIconsApiExtra} and delegates to {@link fetchBaseQuery}. It sends no
 * custom header and does not retry: a CDN read must stay a simple cross-origin request, and the
 * caller offers its own retry.
 */
const lwIconsBaseQuery: BaseQueryFn<string | FetchArgs, unknown, FetchBaseQueryError> = (
  args,
  api,
  extraOptions,
) => {
  const parsed = LwIconsApiExtraSchema.safeParse(api.extra);
  if (!parsed.success) {
    return {
      error: {
        status: "CUSTOM_ERROR" as const,
        error: "lwIconsApiExtra not configured in store extraArgument",
      },
    };
  }
  return fetchBaseQuery({ baseUrl: parsed.data.lwIconsCdnUrl })(args, api, extraOptions);
};

/**
 * Endpoint-less lw-icons CDN api. Register it in the store; use cases add endpoints and tags to this
 * same object — see {@link https://github.com/LedgerHQ/ledger-live/blob/develop/shared/api-services/README.md}.
 */
export const lwIconsApi = createApi({
  reducerPath: LW_ICONS_REDUCER_PATH,
  baseQuery: lwIconsBaseQuery,
  tagTypes: [],
  endpoints: () => ({}),
});

export type LwIconsApi = typeof lwIconsApi;
