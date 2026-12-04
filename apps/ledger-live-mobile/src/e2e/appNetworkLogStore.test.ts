type StoreModule = typeof import("./appNetworkLogStore");

function freshStore(): StoreModule["appNetworkLogStore"] {
  let store: StoreModule["appNetworkLogStore"] | undefined;
  jest.isolateModules(() => {
    store = require("./appNetworkLogStore").appNetworkLogStore;
  });
  if (!store) throw new Error("store did not load");
  return store;
}

const logRequest = (
  store: StoreModule["appNetworkLogStore"],
  url: string,
  method = "GET",
  status = 200,
) =>
  store.addNetworkLog({
    timestamp: "2026-12-04T10:00:00.000Z",
    method,
    url,
    status,
    transport: "fetch",
  });

describe("appNetworkLogStore mock tracking", () => {
  it("leaves entries and summary untouched while no mock is applied", () => {
    const store = freshStore();

    logRequest(store, "https://api.test/v1/assets");

    expect(store.getNetworkLogs()[0]).not.toHaveProperty("mocked");
    expect(store.getSummary()).not.toHaveProperty("mocks");
  });

  it("flags the request a mock answered and the one that reached the network", () => {
    const store = freshStore();
    store.setMockingActive();

    store.recordMockAnswer("GET", "https://api.test/v1/assets");
    logRequest(store, "https://api.test/v1/assets");
    logRequest(store, "https://api.test/v1/rates");

    const [rates, assets] = store.getNetworkLogs();
    expect(assets.mocked).toBe(true);
    expect(rates.mocked).toBe(false);
  });

  it("pairs each answer with one logged request, not every request to that url", () => {
    const store = freshStore();
    store.setMockingActive();

    store.recordMockAnswer("GET", "https://api.test/v1/assets");
    logRequest(store, "https://api.test/v1/assets");
    logRequest(store, "https://api.test/v1/assets");

    expect(store.getNetworkLogs().map(entry => entry.mocked)).toEqual([false, true]);
  });

  it("does not pair an answer with a request of another method", () => {
    const store = freshStore();
    store.setMockingActive();

    store.recordMockAnswer("POST", "https://api.test/v1/quote");
    logRequest(store, "https://api.test/v1/quote", "GET");

    expect(store.getNetworkLogs()[0].mocked).toBe(false);
  });

  it("matches a mock answer to a log entry that differs only by query string and host case", () => {
    const store = freshStore();
    store.setMockingActive();

    store.recordMockAnswer("GET", "https://API.test/v1/assets?token=secret");
    logRequest(store, "https://api.test/v1/assets");

    expect(store.getNetworkLogs()[0].mocked).toBe(true);
  });

  it("counts mocked and passthrough requests by url in the summary", () => {
    const store = freshStore();
    store.setMockingActive();

    store.recordMockAnswer("GET", "https://api.test/v1/assets");
    logRequest(store, "https://api.test/v1/assets");
    logRequest(store, "https://api.test/v1/rates");
    logRequest(store, "https://api.test/v1/rates");

    expect(store.getSummary().mocks).toEqual({
      mockedTotal: 1,
      passthroughTotal: 2,
      mockedUrls: { "GET https://api.test/v1/assets": 1 },
      passthroughUrls: { "GET https://api.test/v1/rates": 2 },
      awaitingCompletion: 0,
      errors: [],
    });
  });

  it("never puts a query string, fragment or credential in the summary", () => {
    const store = freshStore();
    store.setMockingActive();

    store.recordMockAnswer("GET", "https://user:pw@api.test/v1/assets?apiKey=secret#frag");
    logRequest(store, "https://user:pw@api.test/v1/assets?apiKey=secret#frag");
    logRequest(store, "https://api.test/v1/rates?apiKey=secret");

    expect(JSON.stringify(store.getSummary())).not.toMatch(/secret|user:pw|frag/);
  });

  it("reports only the most frequent passthrough urls and groups the overflow", () => {
    const store = freshStore();
    store.setMockingActive();

    for (let i = 0; i < 600; i++) logRequest(store, `https://api.test/v1/token/${i}`);

    const mocks = store.getSummary().mocks;
    expect(Object.keys(mocks?.passthroughUrls ?? {})).toHaveLength(50);
    expect(mocks?.passthroughTotal).toBe(600);
  });

  it("reports what the app saw of the launch rules, even before any mock is applied", () => {
    const store = freshStore();

    store.setLaunchRulesStatus({ argKeys: ["wsPort"], received: false, length: 0 });

    expect(store.getSummary().launchRules).toEqual({
      argKeys: ["wsPort"],
      received: false,
      length: 0,
    });
    expect(store.getSummary()).not.toHaveProperty("mocks");
  });
  it("counts the answers whose request never completed and keeps the first mock errors", () => {
    const store = freshStore();
    store.setMockingActive();

    store.recordMockAnswer("GET", "https://api.test/v1/hung");
    store.recordMockAnswer("GET", "https://api.test/v1/done");
    logRequest(store, "https://api.test/v1/done");
    for (let i = 0; i < 8; i++) store.recordMockError(`error ${i}`);

    const mocks = store.getSummary().mocks;
    expect(mocks?.awaitingCompletion).toBe(1);
    expect(mocks?.errors).toEqual(["error 0", "error 1", "error 2", "error 3", "error 4"]);
  });
});
