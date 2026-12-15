import type {
  FetchBaseQueryError,
  FetchBaseQueryMeta,
  QueryReturnValue,
} from "@reduxjs/toolkit/query";

export type AuthenticatedBaseQueryExtraOptions = {
  authenticated?: boolean;
  refreshAndRetryWhen?: (
    result: QueryReturnValue<unknown, FetchBaseQueryError, FetchBaseQueryMeta>,
  ) => boolean;
};

export type AuthToken = {
  accessToken: string;
  tokenType: string;
};

export type WithTokenOptions<T> = {
  /**
   * `assertCurrent` throws `AuthIdentityChangedError` once the identity the token belongs to is no
   * longer the store's: call it right before sending, after any await.
   */
  queryFn: (token?: AuthToken, assertCurrent?: () => void) => Promise<T>;
  refreshAndRetryWhen?: (result: T) => boolean;
};

export type AuthProvider = {
  withToken<T>(options: WithTokenOptions<T>): Promise<T>;
};
