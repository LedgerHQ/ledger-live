import { configureStore } from "@reduxjs/toolkit";
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { countervaluesApi, cvsApiExtra } from "@shared/api-services";
import { marketAssetAboutApi } from "./api";

const CURRENCIES_URL = "https://cvs.test/v3/currencies";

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

const fetchAbout = (args: { ledgerId: string; lang: string }) =>
  makeStore().dispatch(marketAssetAboutApi.endpoints.getMarketAssetAbout.initiate(args));

const BITCOIN = {
  id: "bitcoin",
  ticker: "btc",
  description: "Bitcoin is a currency.",
  links: {
    website: ["https://bitcoin.org"],
    twitter: "bitcoin",
    whitepaper: "https://bitcoin.org/bitcoin.pdf",
    github: ["https://github.com/bitcoin/bitcoin"],
  },
};

describe("getMarketAssetAbout", () => {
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

  it("is injected into the countervalues api", () => {
    expect(marketAssetAboutApi).toBe(countervaluesApi);
  });

  it("requests the currency by ledger id with a language CVS accepts", async () => {
    const seen: Array<Record<string, string>> = [];
    server.use(
      http.get(CURRENCIES_URL, ({ request }) => {
        seen.push(Object.fromEntries(new URL(request.url).searchParams));
        return HttpResponse.json(BITCOIN);
      }),
    );

    await fetchAbout({ ledgerId: "bitcoin", lang: "pt" });
    await fetchAbout({ ledgerId: "bitcoin", lang: "th" });

    expect(seen).toEqual([
      { id: "bitcoin", language: "pt-br" },
      { id: "bitcoin", language: "en" },
    ]);
  });

  it("returns the description and the links, ignoring the rest", async () => {
    server.use(http.get(CURRENCIES_URL, () => HttpResponse.json(BITCOIN)));

    const result = await fetchAbout({ ledgerId: "bitcoin", lang: "en" });

    expect(result.data).toEqual({
      description: "Bitcoin is a currency.",
      website: "https://bitcoin.org",
      twitter: "https://x.com/bitcoin",
      whitepaper: "https://bitcoin.org/bitcoin.pdf",
    });
  });

  it("does not return an http website", async () => {
    server.use(
      http.get(CURRENCIES_URL, () =>
        HttpResponse.json({
          description: "Stacks.",
          links: { website: ["http://stacks.co/"], twitter: "stacks" },
        }),
      ),
    );

    const result = await fetchAbout({ ledgerId: "stacks", lang: "en" });

    expect(result.data).toEqual({ description: "Stacks.", twitter: "https://x.com/stacks" });
  });

  it("returns null when the asset has no description and no link", async () => {
    server.use(http.get(CURRENCIES_URL, () => HttpResponse.json({ id: "bitcoin" })));

    const result = await fetchAbout({ ledgerId: "bitcoin", lang: "en" });

    expect(result.data).toBeNull();
  });

  it("fails with a described error when the payload does not match the schema", async () => {
    server.use(http.get(CURRENCIES_URL, () => HttpResponse.json({ description: 42 })));

    const result = await fetchAbout({ ledgerId: "bitcoin", lang: "en" });

    expect(result.error).toEqual({
      status: "CUSTOM_ERROR",
      error: expect.stringContaining("description"),
    });
  });

  it("surfaces an HTTP failure as a query error without retrying", async () => {
    let calls = 0;
    server.use(
      http.get(CURRENCIES_URL, () => {
        calls += 1;
        return HttpResponse.json({ error: "no" }, { status: 500 });
      }),
    );

    const result = await fetchAbout({ ledgerId: "bitcoin", lang: "en" });

    expect(result.error).toMatchObject({ status: 500 });
    expect(calls).toBe(1);
  });
});
