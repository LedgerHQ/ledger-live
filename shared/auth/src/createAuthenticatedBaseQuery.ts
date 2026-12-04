import {
  fetchBaseQuery,
  type BaseQueryFn,
  type FetchArgs,
  type FetchBaseQueryArgs,
  type FetchBaseQueryError,
} from "@reduxjs/toolkit/query";
import { AuthRefusedError } from "./errors";
import { getAuthProvider } from "./middleware";
import type { AuthenticatedBaseQueryExtraOptions } from "./types";

type FetchBaseQuery = BaseQueryFn<
  string | FetchArgs,
  unknown,
  FetchBaseQueryError,
  AuthenticatedBaseQueryExtraOptions
>;

const UNAUTHORIZED_STATUSES = new Set([401]); // Only re-authenticate on 401

export function createAuthenticatedBaseQuery(
  baseQueryArgs: FetchBaseQueryArgs,
  { authProviderKey }: { authProviderKey?: string } = {},
): FetchBaseQuery {
  return async (args, api, extraOptions) => {
    if (extraOptions?.authenticated !== false) {
      try {
        return await getAuthProvider(api.dispatch, authProviderKey).withToken({
          async queryFn(token, assertCurrent) {
            if (!token) {
              return fetchBaseQuery(baseQueryArgs)(args, api, extraOptions);
            }
            const send = baseQueryArgs.fetchFn ?? ((...request) => fetch(...request));
            let refusal: unknown;
            const result = await fetchBaseQuery({
              ...baseQueryArgs,
              async prepareHeaders(headers, baseQueryApi) {
                const preparedHeaders =
                  (await baseQueryArgs.prepareHeaders?.(headers, baseQueryApi)) ?? headers;
                preparedHeaders.set("authorization", `${token.tokenType} ${token.accessToken}`);
                return preparedHeaders;
              },
              // Checked as the request leaves: nothing runs between this check and the network.
              fetchFn: (...request) => {
                try {
                  assertCurrent?.();
                } catch (error) {
                  refusal = error;
                  throw error;
                }
                return send(...request);
              },
            })(args, api, extraOptions);
            if (refusal !== undefined) throw refusal;
            return result;
          },

          refreshAndRetryWhen(result) {
            if (extraOptions?.refreshAndRetryWhen) {
              try {
                return extraOptions.refreshAndRetryWhen(result);
              } catch (error) {
                console?.error("AuthenticatedBaseQuery retry predicate failed:", error);
                return false;
              }
            }
            return (
              !!result.error &&
              typeof result.error?.status === "number" &&
              UNAUTHORIZED_STATUSES.has(result.error.status)
            );
          },
        });
      } catch (error) {
        // Sent without a token, a request meant for an identity would act as no one.
        if (error instanceof AuthRefusedError) {
          return { error: { status: "CUSTOM_ERROR", error: error.message } };
        }
        // Authentication failed; fall back to an unauthenticated request.
        console?.warn("AuthenticatedBaseQuery failed to authenticate:", error);
      }
    }

    return fetchBaseQuery(baseQueryArgs)(args, api, extraOptions);
  };
}
