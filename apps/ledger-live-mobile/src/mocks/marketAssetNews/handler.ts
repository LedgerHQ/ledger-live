import { http, HttpResponse } from "msw";
import { mockMarketAssetNews } from "@domain/entity-market-asset-news/schema.mock";

const handlers = [
  http.get("https://countervalues.live.ledger.com/v3/markets/news/:id", () =>
    HttpResponse.json(mockMarketAssetNews()),
  ),
];

export default handlers;
