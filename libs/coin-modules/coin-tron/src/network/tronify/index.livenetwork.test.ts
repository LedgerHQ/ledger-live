import axios, { AxiosError, type InternalAxiosRequestConfig } from "axios";
import type { TronCoinConfig } from "../../config";
import { checkEligibility } from "./index";

// live-network is not mocked here: its interceptors run before our code and shape what reaches it.
// Only the transport is replaced, by an adapter that answers like a server would.
describe("checkEligibility over the real live-network", () => {
  const config = {
    status: { type: "active" },
    energyRent: {
      provider: "tronify",
      tronify: { url: "https://tronify.test", sourceFlag: "ledgerLive" },
    },
  } as unknown as TronCoinConfig;
  const originalAdapter = axios.defaults.adapter;

  afterEach(() => {
    axios.defaults.adapter = originalAdapter;
  });

  it.each([400, 403, 500])(
    "does not carry the body text of an HTTP %i answer into the thrown error",
    async status => {
      axios.defaults.adapter = async (request: InternalAxiosRequestConfig) => {
        throw new AxiosError(
          "Request failed",
          String(status),
          request,
          {},
          {
            status,
            statusText: "",
            headers: {},
            config: request,
            data: { message: "Country FR" },
          },
        );
      };

      const error = await checkEligibility(jest.fn(), config).catch((e: unknown) => e);

      expect(error).toMatchObject({
        name: "TronifyApiError",
        rule: "eligibilityTransport",
        status,
      });
      expect((error as Error).message).not.toContain("Country FR");
    },
  );
});
