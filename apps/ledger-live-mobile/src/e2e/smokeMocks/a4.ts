import { http, HttpResponse } from "msw";

const A4_VERSION = "mock-account-version";

export const A4_BASE_URLS = [
  "https://explorers.api.live.ledger.com/a4",
  "https://explorers.api.live.ppr.ledger-test.com/a4",
  "https://explorers.api.live.stg.ledger-test.com/a4",
];

/** The account registry answers that every account is registered and in sync. */
const handlers = A4_BASE_URLS.map(baseUrl =>
  http.get(`${baseUrl}/:network/v2/account/:accountId`, ({ params }) =>
    HttpResponse.json(
      {
        id: params.accountId,
        createdAt: "2026-01-01T00:00:00Z",
        version: A4_VERSION,
        status: "Synchronized",
      },
      { headers: { "a4-account-version": A4_VERSION } },
    ),
  ),
);

export default handlers;
