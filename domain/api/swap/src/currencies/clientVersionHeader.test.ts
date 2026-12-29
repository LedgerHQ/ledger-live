import { createRequire } from "node:module";
import path from "node:path";
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { fetchCurrencyAll } from "./fetchCurrencyAll";

const baseUrl = "https://swap.test/v5";
const clientVersion = "lld/test-header";
const liveCommonRequire = createRequire(
  path.resolve(__dirname, "../../../../../libs/ledger-live-common/package.json"),
);

const receivedHeaders = jest.fn<void, [string | null]>();
const server = setupServer(
  http.get(`${baseUrl}/currencies/all`, ({ request }) => {
    receivedHeaders(request.headers.get("X-Ledger-Client-Version"));
    return HttpResponse.json({ from: [], to: [] });
  }),
);

describe("X-Ledger-Client-Version header", () => {
  beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
  afterAll(() => server.close());

  it("should reach a swap request when the app client sets the version", async () => {
    const appNetwork = liveCommonRequire("@ledgerhq/live-network");
    appNetwork.setNetworkState({ ledgerClientVersion: clientVersion });

    await fetchCurrencyAll({ baseUrl }, { providers: ["oneinch"] });

    expect(receivedHeaders).toHaveBeenCalledWith(clientVersion);
  });
});
