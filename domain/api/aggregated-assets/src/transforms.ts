import type { FetchBaseQueryMeta } from "@reduxjs/toolkit/query/react";
import type { AssetsDataWithPagination } from "./types";
import { parseAssetsResponse } from "./internals/parseResponse";

export function transformAssetsResponse(
  response: unknown,
  meta?: FetchBaseQueryMeta,
): AssetsDataWithPagination {
  const nextCursor = meta?.response?.headers.get("x-ledger-next") || undefined;

  return {
    ...parseAssetsResponse(response),
    pagination: {
      nextCursor,
    },
  };
}
