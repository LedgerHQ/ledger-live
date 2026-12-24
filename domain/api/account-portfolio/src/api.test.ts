import { configureStore, isAction, type Middleware } from "@reduxjs/toolkit";
import { HttpResponse, http } from "msw";
import { setupServer } from "msw/node";
import { PortfolioId } from "@domain/entity-client-identity";
import { portfolioApi, portfolioApiExtra } from "@shared/api-services";
import { accountPortfolioApi } from "./api";
import { PortfolioAccountIdSchema } from "./schema";
import type { PortfolioReadParams } from "./types";

const SERVICE_URL = "https://portfolio.test";
const server = setupServer();

const portfolioId = PortfolioId.fromString("p1");
const account = PortfolioAccountIdSchema.parse("acc-1");

const updateView = {
  network: "ethereum",
  account_id: "acc-1",
  time: "2025-01-01T00:00:00Z",
  tx: { hash: "0xt" },
  failed: false,
  fee: { asset: "ethereum", amount: "21" },
  events: {},
};

describe("accountPortfolioApi", () => {
  let fetchSpy: jest.SpyInstance;

  let store: ReturnType<typeof createStore> | undefined;
  const makeStore = (...args: Parameters<typeof createStore>) => {
    store = createStore(...args);
    return store;
  };
  const createStore = (url = SERVICE_URL, extraMiddleware: Middleware[] = []) =>
    configureStore({
      reducer: { [portfolioApi.reducerPath]: portfolioApi.reducer },
      middleware: getDefaultMiddleware =>
        getDefaultMiddleware({
          serializableCheck: false,
          thunk: { extraArgument: portfolioApiExtra({ portfolioServiceUrl: url }) },
        }).concat(portfolioApi.middleware, ...extraMiddleware),
    });

  const cacheKeysOf = (store: ReturnType<typeof makeStore>) =>
    Object.keys(store.getState()[portfolioApi.reducerPath].queries);

  const respond = (body: unknown) => {
    fetchSpy = jest.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify(body), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }),
    );
  };

  const endpoint = jest.fn<Response, [{ request: Request }]>();
  const requestedPaths = () =>
    endpoint.mock.calls.map(([{ request }]) => new URL(request.url).pathname);

  beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
  beforeEach(() => {
    endpoint.mockReset();
  });
  afterEach(() => {
    fetchSpy?.mockRestore();
    server.resetHandlers();
    store?.dispatch(portfolioApi.util.resetApiState());
  });
  afterAll(() => server.close());

  it("puts the portfolio id in the path and returns the payload", async () => {
    respond({ items: [updateView], nextToken: null });

    const page = await makeStore()
      .dispatch(
        accountPortfolioApi.endpoints.getUpdates.initiate({
          portfolioId,
          account,
          currency: "eur",
        }),
      )
      .unwrap();

    const url = new URL((fetchSpy.mock.calls[0][0] as Request).url);
    expect(url.pathname).toBe("/v1/portfolio/p1/updates");
    expect(url.searchParams.get("account")).toBe("acc-1");
    expect(url.searchParams.has("portfolioId")).toBe(false);
    expect(page.items[0]).toEqual(expect.objectContaining({ events: {}, tx: { hash: "0xt" } }));
  });

  it("keeps the payload and the schema issues when a checked field drifts", async () => {
    const body = { items: [{ ...updateView, failed: "no" }] };
    respond(body);

    const result = await makeStore().dispatch(
      accountPortfolioApi.endpoints.getUpdates.initiate({ portfolioId }),
    );

    expect(result.error).toMatchObject({
      status: "CUSTOM_ERROR",
      data: { httpStatus: 200, body, issues: expect.any(Array) },
    });
  });

  it("reads the block and the peers of a confirmed update", async () => {
    const block = { hash: "0xb", height: 100, time: "2025-01-01T00:00:00Z" };
    respond({ items: [{ ...updateView, block, senders: ["0xa"], recipients: ["0xb"] }] });

    const page = await makeStore()
      .dispatch(accountPortfolioApi.endpoints.getUpdates.initiate({ portfolioId }))
      .unwrap();

    expect(page.items[0]).toMatchObject({ block, senders: ["0xa"], recipients: ["0xb"] });
  });

  it("rejects an update whose block has a negative height", async () => {
    const block = { hash: "0xb", height: -1, time: "2025-01-01T00:00:00Z" };
    respond({ items: [{ ...updateView, block }] });

    const result = await makeStore().dispatch(
      accountPortfolioApi.endpoints.getUpdates.initiate({ portfolioId }),
    );

    expect(result.error).toMatchObject({
      status: "CUSTOM_ERROR",
      data: { issues: [expect.objectContaining({ path: ["items", 0, "block", "height"] })] },
    });
  });

  it("rejects an update whose time has no offset", async () => {
    respond({ items: [{ ...updateView, time: "2025-01-01T00:00:00" }] });

    const result = await makeStore().dispatch(
      accountPortfolioApi.endpoints.getUpdates.initiate({ portfolioId }),
    );

    expect(result.error).toMatchObject({
      status: "CUSTOM_ERROR",
      data: { issues: [expect.objectContaining({ path: ["items", 0, "time"] })] },
    });
  });

  it("rejects a balance history point whose time has no offset", async () => {
    const point = {
      network: "ethereum",
      account_id: "acc-1",
      asset: "ethereum",
      time: "2025-01-01",
      value: "1",
    };
    respond({
      items: [{ type: "success", network: "ethereum", account_id: "acc-1", items: [point] }],
    });

    const result = await makeStore().dispatch(
      accountPortfolioApi.endpoints.getBalanceHistory.initiate({ portfolioId }),
    );

    expect(result.error).toMatchObject({ status: "CUSTOM_ERROR" });
  });

  describe("privacy of the portfolio id", () => {
    const rawId = "raw-portfolio-id";
    const secret = PortfolioId.fromString(rawId);

    function makeRecordingStore() {
      const args: unknown[] = [];
      const recordArgs: Middleware = () => next => action => {
        if (isAction(action) && "meta" in action) {
          const { meta } = action;
          if (typeof meta === "object" && meta !== null && "arg" in meta) args.push(meta.arg);
        }
        return next(action);
      };
      const store = makeStore(undefined, [recordArgs]);
      return { store, args };
    }

    it("sends the raw id but keeps it out of the cache key, the state and the action args of a read", async () => {
      endpoint.mockImplementation(() => HttpResponse.json({ items: [] }));
      server.use(http.get(`${SERVICE_URL}/v1/portfolio/:id/balance`, endpoint));
      const { store, args } = makeRecordingStore();

      await store
        .dispatch(accountPortfolioApi.endpoints.getBalance.initiate({ portfolioId: secret }))
        .unwrap();

      expect(requestedPaths()).toEqual([`/v1/portfolio/${rawId}/balance`]);
      expect(cacheKeysOf(store)).toEqual([
        expect.stringMatching(
          /^getBalance\(\{"portfolioId":"\[PortfolioId:REDACTED\]","portfolioNumber":\d+\}\)$/,
        ),
      ]);
      expect(JSON.stringify(store.getState())).not.toContain(rawId);
      expect(args).not.toHaveLength(0);
      expect(JSON.stringify(args)).not.toContain(rawId);
    });

    it("keeps the raw id out of the state and the action args of a write", async () => {
      endpoint.mockImplementation(() => HttpResponse.json({ id: "service-id" }));
      server.use(http.put(`${SERVICE_URL}/v1/portfolio/:id`, endpoint));
      const { store, args } = makeRecordingStore();

      await store
        .dispatch(accountPortfolioApi.endpoints.createPortfolio.initiate({ portfolioId: secret }))
        .unwrap();

      expect(requestedPaths()).toEqual([`/v1/portfolio/${rawId}`]);
      expect(JSON.stringify(store.getState())).not.toContain(rawId);
      expect(args).not.toHaveLength(0);
      expect(JSON.stringify(args)).not.toContain(rawId);
    });
  });

  describe("cache entries", () => {
    const FORCED = { forceRefetch: true, subscribe: false } as const;
    const { getPortfolio, getBalance, getBalanceHistory, getUpdates } =
      accountPortfolioApi.endpoints;

    const answerWith = (bodyOf: (pathname: string) => object) => {
      endpoint.mockImplementation(({ request }) =>
        HttpResponse.json(bodyOf(new URL(request.url).pathname)),
      );
      server.use(http.get(`${SERVICE_URL}/v1/portfolio/*`, endpoint));
    };

    it("answers concurrent reads of two portfolios each with its own", async () => {
      answerWith(pathname => ({ id: `answer to ${pathname}` }));
      const store = makeStore();
      const read = (id: string) =>
        store
          .dispatch(getPortfolio.initiate({ portfolioId: PortfolioId.fromString(id) }, FORCED))
          .unwrap();

      const portfolios = await Promise.all([read("first"), read("second")]);

      expect(portfolios.map(({ id }) => id)).toEqual([
        "answer to /v1/portfolio/first",
        "answer to /v1/portfolio/second",
      ]);
      expect(requestedPaths().sort()).toEqual(["/v1/portfolio/first", "/v1/portfolio/second"]);
    });

    it("shares one entry between two instances of the same id", async () => {
      answerWith(() => ({ id: "service-id" }));
      const store = makeStore();
      const read = () =>
        store
          .dispatch(getPortfolio.initiate({ portfolioId: PortfolioId.fromString("same") }))
          .unwrap();

      await read();
      await read();

      expect(endpoint).toHaveBeenCalledTimes(1);
      expect(cacheKeysOf(store)).toHaveLength(1);
    });

    type Store = ReturnType<typeof makeStore>;

    it.each([
      [
        "getBalance",
        (store: Store, params: PortfolioReadParams) =>
          store.dispatch(getBalance.initiate(params, FORCED)),
      ],
      [
        "getBalanceHistory",
        (store: Store, params: PortfolioReadParams) =>
          store.dispatch(getBalanceHistory.initiate(params, FORCED)),
      ],
      [
        "getUpdates",
        (store: Store, params: PortfolioReadParams) =>
          store.dispatch(getUpdates.initiate(params, FORCED)),
      ],
    ])("keeps the portfolios and the other arguments of %s apart", async (_, read) => {
      answerWith(() => ({ items: [] }));
      const store = makeStore();
      const first = PortfolioId.fromString("first");
      const second = PortfolioId.fromString("second");

      await Promise.all([
        read(store, { portfolioId: first }),
        read(store, { portfolioId: second }),
        read(store, { portfolioId: first, account }),
      ]);

      expect(endpoint).toHaveBeenCalledTimes(3);
      expect(cacheKeysOf(store)).toHaveLength(3);
    });
  });

  it("does not call the service when its url is empty", async () => {
    fetchSpy = jest.spyOn(globalThis, "fetch");

    const result = await makeStore("").dispatch(
      accountPortfolioApi.endpoints.getPortfolio.initiate({ portfolioId }),
    );

    expect(result.isError).toBe(true);
    expect(fetchSpy).not.toHaveBeenCalled();
  });
});
