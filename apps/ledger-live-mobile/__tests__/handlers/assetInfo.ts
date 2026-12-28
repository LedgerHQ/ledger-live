import { http, HttpResponse } from "msw";

export const assetAboutMock = {
  id: "bitcoin",
  description: "Bitcoin is a currency.",
  links: { website: ["https://bitcoin.org"] },
};

export const assetNewsMock = [
  {
    title: "Spot ETF inflows hit a monthly high",
    url: "https://www.theblock.co/",
    source: "The Block",
    publishedAt: "2026-12-14T08:00:00.000Z",
    imageUrl: "https://picsum.photos/seed/ll-news-1/160/160",
  },
];

const assetInfoHandlers = [
  http.get("https://countervalues.live.ledger.com/v3/currencies", () =>
    HttpResponse.json(assetAboutMock),
  ),
  http.get("https://countervalues.live.ledger.com/v3/markets/news/:id", () =>
    HttpResponse.json(assetNewsMock),
  ),
];

export default assetInfoHandlers;
