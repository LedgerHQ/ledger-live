import { configureStore } from "@reduxjs/toolkit";
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { countervaluesApi, cvsApiExtra } from "@shared/api-services";
import { mockMarketAssetNews } from "@domain/entity-market-asset-news/schema.mock";
import { marketAssetNewsApi } from "./api";

const NEWS_URL = "https://cvs.test/v3/markets/news/bitcoin";

const makeStore = () =>
  configureStore({
    reducer: { [countervaluesApi.reducerPath]: countervaluesApi.reducer },
    middleware: gdm =>
      gdm({
        thunk: {
          extraArgument: cvsApiExtra({ getCountervaluesServiceUrl: () => "https://cvs.test" }),
        },
      }).concat(countervaluesApi.middleware),
  });

const fetchNews = (args: { marketId: string; lang: string; limit?: number }) =>
  makeStore().dispatch(marketAssetNewsApi.endpoints.getMarketAssetNews.initiate(args));

describe("getMarketAssetNews", () => {
  const server = setupServer();

  beforeAll(() => {
    server.listen({ onUnhandledRequest: "error" });
  });
  afterEach(() => {
    server.resetHandlers();
  });
  afterAll(() => {
    server.close();
  });

  it("is injected into the Countervalues service api", () => {
    expect(marketAssetNewsApi).toBe(countervaluesApi);
  });

  it("requests the asset news with the language and the default limit", async () => {
    let seenUrl: URL | undefined;
    server.use(
      http.get(NEWS_URL, ({ request }) => {
        seenUrl = new URL(request.url);
        return HttpResponse.json(mockMarketAssetNews());
      }),
    );

    await fetchNews({ marketId: "bitcoin", lang: "fr" });

    expect(Object.fromEntries(seenUrl?.searchParams ?? [])).toEqual({ lang: "fr", limit: "10" });
  });

  it("sends a language CVS accepts for the Brazilian Portuguese locale of the apps", async () => {
    let lang: string | null = null;
    server.use(
      http.get(NEWS_URL, ({ request }) => {
        lang = new URL(request.url).searchParams.get("lang");
        return HttpResponse.json([]);
      }),
    );

    await fetchNews({ marketId: "bitcoin", lang: "pt-BR" });

    expect(lang).toBe("pt-br");
  });

  it("returns the validated news", async () => {
    const news = mockMarketAssetNews();
    server.use(http.get(NEWS_URL, () => HttpResponse.json(news)));

    const result = await fetchNews({ marketId: "bitcoin", lang: "en" });

    expect(result.data).toEqual(news);
  });

  it("returns an empty list when the asset has no news", async () => {
    server.use(http.get(NEWS_URL, () => HttpResponse.json([])));

    const result = await fetchNews({ marketId: "bitcoin", lang: "en" });

    expect(result.data).toEqual([]);
  });

  it("drops the items that are not valid and keeps the others", async () => {
    const [valid] = mockMarketAssetNews();
    server.use(
      http.get(NEWS_URL, () =>
        HttpResponse.json([
          { title: "no url" },
          valid,
          { ...valid, url: "http://www.theblock.co/" },
        ]),
      ),
    );

    const result = await fetchNews({ marketId: "bitcoin", lang: "en" });

    expect(result.data).toEqual([valid]);
  });

  it("keeps an item whose image is not https, without the image", async () => {
    const [valid] = mockMarketAssetNews();
    server.use(
      http.get(NEWS_URL, () =>
        HttpResponse.json([{ ...valid, imageUrl: "http://example.org/image.png" }]),
      ),
    );

    const result = await fetchNews({ marketId: "bitcoin", lang: "en" });

    expect(result.data).toEqual([{ ...valid, imageUrl: undefined }]);
  });

  it("fails with a described error when the payload is not a list", async () => {
    server.use(http.get(NEWS_URL, () => HttpResponse.json({ items: [] })));

    const result = await fetchNews({ marketId: "bitcoin", lang: "en" });

    expect(result.error).toEqual({
      status: "CUSTOM_ERROR",
      error: expect.stringContaining("expected array"),
    });
  });

  it("surfaces a 404 as a query error without retrying", async () => {
    let calls = 0;
    server.use(
      http.get(NEWS_URL, () => {
        calls += 1;
        return HttpResponse.json({ status: 404 }, { status: 404 });
      }),
    );

    const result = await fetchNews({ marketId: "bitcoin", lang: "en" });

    expect(result.error).toMatchObject({ status: 404 });
    expect(calls).toBe(1);
  });
});
