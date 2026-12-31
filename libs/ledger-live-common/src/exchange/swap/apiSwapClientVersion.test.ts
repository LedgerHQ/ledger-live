import { fetchCurrencyAll } from "@domain/api-swap";
import { getNetworkState, setNetworkState } from "@ledgerhq/live-network";
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";

const baseUrl = "https://swap.test/v5";
const clientVersion = "lld/test-header";

const receivedHeaders = jest.fn<void, [string | null]>();
const server = setupServer(
  http.get(`${baseUrl}/currencies/all`, ({ request }) => {
    receivedHeaders(request.headers.get("X-Ledger-Client-Version"));
    return HttpResponse.json({ from: [], to: [] });
  }),
);

describe("X-Ledger-Client-Version header of the api-swap requests", () => {
  const { ledgerClientVersion } = getNetworkState();

  beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
  afterAll(() => {
    setNetworkState({ ledgerClientVersion });
    server.close();
  });

  it("should reach a swap request when the app client sets the version", async () => {
    setNetworkState({ ledgerClientVersion: clientVersion });

    await fetchCurrencyAll({ baseUrl }, { providers: ["oneinch"] });

    expect(receivedHeaders).toHaveBeenCalledWith(clientVersion);
  });
});
