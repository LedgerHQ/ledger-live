import { http, HttpResponse } from "msw";
import { mockMarketAssetNews } from "@domain/entity-market-asset-news/schema.mock";

const handlers = [
  http.get("https://countervalues.live.ledger.com/v3/markets/news/:id", () => {
    return HttpResponse.json(mockMarketAssetNews());
  }),
  http.get("https://countervalues.live.ledger.com/v3/currencies", ({ request }) => {
    const id = new URL(request.url).searchParams.get("id");
    return HttpResponse.json({
      id,
      description: "Bitcoin is a decentralised digital currency, without a central bank.",
      links: { website: ["https://bitcoin.org"], twitter: "bitcoin" },
    });
  }),
];

export default handlers;
