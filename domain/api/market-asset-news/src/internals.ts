import type { FetchBaseQueryError, NamedSchemaError } from "@reduxjs/toolkit/query";

/** RTK Query cache tags owned by the market asset news use case. */
export const MARKET_ASSET_NEWS_TAGS = ["MarketAssetNews"] as const;

/** Three minutes, in seconds. */
export const MARKET_ASSET_NEWS_KEEP_UNUSED_DATA_FOR = 3 * 60;

export function describeSchemaFailure(error: NamedSchemaError): FetchBaseQueryError {
  const issues = error.issues
    .map(issue => {
      const path = issue.path?.map(String).join(".");
      return path ? `${path}: ${issue.message}` : issue.message;
    })
    .join("; ");

  return {
    status: "CUSTOM_ERROR",
    error: `${error.schemaName} rejected the response — ${issues}`,
  };
}

export const DEFAULT_NEWS_LIMIT = 10;
