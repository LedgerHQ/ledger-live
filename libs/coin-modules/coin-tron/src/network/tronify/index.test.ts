import type { Logger } from "@ledgerhq/coin-module-framework/config";
import network from "@ledgerhq/live-network";
import type { TronCoinConfig } from "../../config";
import { EnergyRentProviderNotConfigured } from "../../types/errors";
import {
  TRADE_INFO_TIMEOUT_MS,
  UPLOAD_HASH_TIMEOUT_MS,
  addTronRentRecord,
  checkEligibility,
  queryPreorderInfo,
  tradeInfo,
  uploadHash,
} from "./index";
import type { TronifyEnergyOrderParams } from "./types";

jest.mock("@ledgerhq/live-network", () => ({ __esModule: true, default: jest.fn() }));

const mockedNetwork = network as jest.MockedFunction<typeof network>;

const mockLogger: Logger = jest.fn();

const TRONIFY_URL = "https://open.tronify.io";
const SOURCE_FLAG = "ledgerLive";

const buildConfig = (tronify?: { url: string; sourceFlag: string }): TronCoinConfig =>
  ({
    status: { type: "active" },
    name: "Tron",
    unit: { name: "TRX", code: "TRX", magnitude: 6 },
    explorer: { url: "https://tron.coin.ledger.com" },
    energyRent: tronify ? { provider: "tronify", tronify } : undefined,
  }) as unknown as TronCoinConfig;

const envelope = <T>(data: T, resCode = 100, resMsg = "Success") => ({
  data: { resCode, resMsg, data },
});

const orderParams: TronifyEnergyOrderParams = {
  fromAddress: "TKghVbeEzvrV8GLK3YE1gRrjVHSf8rGB6k",
  pledgeAddress: "TKghVbeEzvrV8GLK3YE1gRrjVHSf8rGB6k",
  pledgeNum: 32000,
  pledgeDay: "0",
  pledgeHour: "0",
  pledgeMinute: "10",
  extraTrxNum: "0",
};

describe("tronify network client", () => {
  let config: TronCoinConfig;

  beforeEach(() => {
    mockedNetwork.mockReset();
    jest.mocked(mockLogger).mockClear();
    config = buildConfig({ url: TRONIFY_URL, sourceFlag: SOURCE_FLAG });
  });

  it("rejects with EnergyRentProviderNotConfigured when energyRent is absent", async () => {
    config = buildConfig(undefined);
    await expect(queryPreorderInfo(mockLogger, config, orderParams)).rejects.toBeInstanceOf(
      EnergyRentProviderNotConfigured,
    );
  });

  // The config type requires `tronify` alongside the provider id, but coin-config reaches us as
  // unvalidated remote JSON — hence the runtime guard this covers.
  it("rejects with EnergyRentProviderNotConfigured when remote config omits the tronify settings", async () => {
    config = {
      status: { type: "active" },
      explorer: { url: "https://tron.coin.ledger.com" },
      energyRent: { provider: "tronify" },
    } as never;

    await expect(queryPreorderInfo(mockLogger, config, orderParams)).rejects.toBeInstanceOf(
      EnergyRentProviderNotConfigured,
    );
  });

  it.each([
    { url: "", sourceFlag: SOURCE_FLAG },
    { url: "   ", sourceFlag: SOURCE_FLAG },
    { url: TRONIFY_URL, sourceFlag: "" },
    { url: {}, sourceFlag: SOURCE_FLAG },
    { url: TRONIFY_URL, sourceFlag: 1 },
  ])("rejects a tronify config with url/sourceFlag %o (no network call)", async tronify => {
    config = {
      status: { type: "active" },
      explorer: { url: "https://tron.coin.ledger.com" },
      energyRent: { provider: "tronify", tronify },
    } as never;
    await expect(queryPreorderInfo(mockLogger, config, orderParams)).rejects.toBeInstanceOf(
      EnergyRentProviderNotConfigured,
    );
    expect(mockedNetwork).not.toHaveBeenCalled();
  });

  describe("queryPreorderInfo", () => {
    it("POSTs to the endpoint with injected orderType/tradeType/sourceFlag and returns data", async () => {
      const data = { payCoinCode: "USDT", payCoinAmt: "3.12" };
      mockedNetwork.mockResolvedValueOnce(envelope(data) as never);

      const result = await queryPreorderInfo(mockLogger, config, orderParams);

      expect(result).toEqual(data);
      expect(mockedNetwork).toHaveBeenCalledWith(
        expect.objectContaining({
          method: "POST",
          url: `${TRONIFY_URL}/api/tronRent/queryPreorderInfo`,
          data: expect.objectContaining({
            ...orderParams,
            orderType: "ENERGY",
            tradeType: "fastTrade",
            sourceFlag: SOURCE_FLAG,
          }),
        }),
      );
    });

    it("throws TronifyApiError carrying resCode on a non-100 response", async () => {
      mockedNetwork.mockResolvedValueOnce(
        envelope({}, 132, "pledgeNum cannot be less than 15000") as never,
      );

      await expect(queryPreorderInfo(mockLogger, config, orderParams)).rejects.toMatchObject({
        name: "TronifyApiError",
        resCode: 132,
      });
    });
  });

  describe("addTronRentRecord", () => {
    it("returns the created order and unsigned transaction", async () => {
      const data = {
        orderId: "order-1",
        transaction: { visible: false, txID: "abc", raw_data: {}, raw_data_hex: "0x" },
        payCoinCode: "USDT",
        payCoinAmt: "3.12",
      };
      mockedNetwork.mockResolvedValueOnce(envelope(data) as never);

      const result = await addTronRentRecord(mockLogger, config, orderParams);

      expect(result).toEqual(data);
      expect(mockedNetwork).toHaveBeenCalledWith(
        expect.objectContaining({ url: `${TRONIFY_URL}/api/tronRent/addTronRentRecord` }),
      );
    });
  });

  describe("uploadHash", () => {
    it("POSTs the signed payment without a sourceFlag", async () => {
      mockedNetwork.mockResolvedValueOnce(envelope({}) as never);
      const signedData = {
        visible: false,
        txID: "abc",
        raw_data: {},
        raw_data_hex: "0x",
        signature: ["sig"],
      };

      await uploadHash(mockLogger, config, { orderId: "order-1", fromHash: "abc", signedData });

      const body = mockedNetwork.mock.calls[0][0].data as Record<string, unknown>;
      expect(body).toEqual({ orderId: "order-1", fromHash: "abc", signedData });
      expect(body).not.toHaveProperty("sourceFlag");
    });

    describe("that never completes", () => {
      beforeEach(() => jest.useFakeTimers());
      afterEach(() => jest.useRealTimers());

      it("rejects at its deadline, so the payment is left to the chain", async () => {
        mockedNetwork.mockImplementationOnce(() => new Promise(() => {}));

        const error = uploadHash(mockLogger, config, {
          orderId: "order-1",
          fromHash: "abc",
          signedData: {} as never,
        }).catch((e: unknown) => e);
        await jest.advanceTimersByTimeAsync(UPLOAD_HASH_TIMEOUT_MS);

        expect(await error).toMatchObject({ name: "TronifyApiError", rule: "requestDeadline" });
        expect(mockedNetwork.mock.calls[0][0].timeout).toBe(UPLOAD_HASH_TIMEOUT_MS);
        expect(jest.getTimerCount()).toBe(0);
      });
    });
  });

  describe("checkEligibility", () => {
    const ELIGIBILITY_TIMEOUT_MS = 5_000;

    it("resolves to allowed when Tronify does not block the user", async () => {
      mockedNetwork.mockResolvedValueOnce(envelope({ blocked: false }) as never);

      await expect(checkEligibility(mockLogger, config)).resolves.toBe("allowed");
    });

    it("resolves to blocked when Tronify blocks the user", async () => {
      mockedNetwork.mockResolvedValueOnce(envelope({ blocked: true }) as never);

      await expect(checkEligibility(mockLogger, config)).resolves.toBe("blocked");
    });

    it("POSTs under the Tronify API with an explicit timeout and no TRON address", async () => {
      mockedNetwork.mockResolvedValueOnce(envelope({ blocked: false }) as never);

      await checkEligibility(mockLogger, config);

      const request = mockedNetwork.mock.calls[0][0];
      expect(request).toMatchObject({
        method: "POST",
        url: expect.stringMatching(new RegExp(`^${TRONIFY_URL}/api/tronRent/`)),
        timeout: ELIGIBILITY_TIMEOUT_MS,
      });
      expect(request.data).toEqual({ sourceFlag: SOURCE_FLAG });
    });

    it("throws TronifyApiError carrying resCode on a non-100 response", async () => {
      mockedNetwork.mockResolvedValueOnce(envelope({ blocked: false }, 500, "internal") as never);

      await expect(checkEligibility(mockLogger, config)).rejects.toMatchObject({
        name: "TronifyApiError",
        resCode: 500,
      });
    });

    it("never resolves to allowed on a non-100 response, even when the data says allowed", async () => {
      mockedNetwork.mockResolvedValueOnce(envelope({ blocked: false }, 132, "error") as never);

      await expect(checkEligibility(mockLogger, config)).rejects.toMatchObject({
        name: "TronifyApiError",
        resCode: 132,
      });
    });

    it("keeps the raw resMsg out of the log and the error on a non-100 response", async () => {
      mockedNetwork.mockResolvedValueOnce(envelope({ blocked: false }, 132, "Country FR") as never);

      const error = await checkEligibility(mockLogger, config).catch((e: unknown) => e);

      expect(error).toMatchObject({ name: "TronifyApiError", resCode: 132 });
      expect((error as Error).message).not.toContain("Country FR");
      expect(JSON.stringify((mockLogger as jest.Mock).mock.calls)).not.toContain("Country FR");
      expect(mockLogger).toHaveBeenCalledWith("tronify-error", expect.any(String), {
        endpoint: "checkEligibility",
        resCode: 132,
      });
    });

    it.each([["Country FR"], [["Country FR"]], [{ city: "Country FR" }], [null], ["132"]])(
      "drops a non-numeric resCode (%j) from the error and the log",
      async resCode => {
        mockedNetwork.mockResolvedValueOnce(
          envelope({ blocked: false }, resCode as never, "Country FR") as never,
        );

        const error = await checkEligibility(mockLogger, config).catch((e: unknown) => e);

        expect(error).toMatchObject({ name: "TronifyApiError" });
        expect((error as { resCode?: unknown }).resCode).toBeUndefined();
        expect(JSON.stringify(error)).not.toContain("Country FR");
        expect((error as Error).message).not.toContain("Country FR");
        expect(JSON.stringify((mockLogger as jest.Mock).mock.calls)).not.toContain("Country FR");
        expect(JSON.stringify((mockLogger as jest.Mock).mock.calls)).not.toContain("132");
      },
    );

    it("rejects on a transport error without echoing the original message", async () => {
      mockedNetwork.mockRejectedValueOnce(new Error("Network Error: Country FR"));

      const error = await checkEligibility(mockLogger, config).catch((e: unknown) => e);

      expect(error).toMatchObject({ name: "TronifyApiError", rule: "eligibilityTransport" });
      expect((error as Error).message).not.toContain("Country FR");
      expect((error as Error).cause).toBeUndefined();
    });

    it("keeps only a numeric status and an errno-style code from a transport error", async () => {
      mockedNetwork.mockRejectedValueOnce(
        Object.assign(new Error("Country FR"), {
          status: 503,
          code: "ECONNRESET",
          msg: "Country FR",
        }),
      );

      const error = await checkEligibility(mockLogger, config).catch((e: unknown) => e);

      expect(error).toMatchObject({
        rule: "eligibilityTransport",
        status: 503,
        code: "ECONNRESET",
      });
      expect(JSON.stringify(error)).not.toContain("Country FR");
    });

    it.each([
      { status: "503", code: "Country FR" },
      { status: undefined, code: 7 },
    ])("drops a status or code that is not a number or an errno name (%o)", async fields => {
      mockedNetwork.mockRejectedValueOnce(Object.assign(new Error("boom"), fields));

      const error = await checkEligibility(mockLogger, config).catch((e: unknown) => e);

      expect(error).not.toHaveProperty("status");
      expect(error).not.toHaveProperty("code");
    });

    describe("overall deadline (headers and body)", () => {
      beforeEach(() => jest.useFakeTimers());
      afterEach(() => jest.useRealTimers());

      it("rejects when the answer never completes, as a server trickling its body does", async () => {
        mockedNetwork.mockImplementationOnce(() => new Promise(() => {}));

        const error = checkEligibility(mockLogger, config).catch((e: unknown) => e);
        await jest.advanceTimersByTimeAsync(ELIGIBILITY_TIMEOUT_MS);

        expect(await error).toMatchObject({ name: "TronifyApiError", rule: "eligibilityDeadline" });
        expect(jest.getTimerCount()).toBe(0);
      });

      it("never resolves to allowed when the answer lands after the deadline", async () => {
        mockedNetwork.mockImplementationOnce(
          () =>
            new Promise(resolve =>
              setTimeout(
                () => resolve(envelope({ blocked: false }) as never),
                ELIGIBILITY_TIMEOUT_MS + 1,
              ),
            ),
        );

        const error = checkEligibility(mockLogger, config).catch((e: unknown) => e);
        await jest.advanceTimersByTimeAsync(ELIGIBILITY_TIMEOUT_MS + 1);

        expect(await error).toMatchObject({ name: "TronifyApiError", rule: "eligibilityDeadline" });
      });

      it("still resolves to allowed when the answer lands before the deadline", async () => {
        mockedNetwork.mockImplementationOnce(
          () =>
            new Promise(resolve =>
              setTimeout(
                () => resolve(envelope({ blocked: false }) as never),
                ELIGIBILITY_TIMEOUT_MS - 1,
              ),
            ),
        );

        const answer = checkEligibility(mockLogger, config);
        await jest.advanceTimersByTimeAsync(ELIGIBILITY_TIMEOUT_MS);

        await expect(answer).resolves.toBe("allowed");
        expect(jest.getTimerCount()).toBe(0);
      });
    });

    it.each([[undefined], [null], [{}], [{ blocked: "no" }], [{ blocked: 0 }]])(
      "rejects an answer it cannot read as allowed or blocked (%o)",
      async data => {
        mockedNetwork.mockResolvedValueOnce(envelope(data) as never);

        await expect(checkEligibility(mockLogger, config)).rejects.toMatchObject({
          name: "TronifyApiError",
          rule: "eligibilityAnswer",
        });
      },
    );

    it("rejects with EnergyRentProviderNotConfigured without calling the network", async () => {
      config = buildConfig(undefined);

      await expect(checkEligibility(mockLogger, config)).rejects.toBeInstanceOf(
        EnergyRentProviderNotConfigured,
      );
      expect(mockedNetwork).not.toHaveBeenCalled();
    });

    it("leaves the timeout off the other Tronify calls", async () => {
      mockedNetwork.mockResolvedValueOnce(envelope({ payCoinCode: "USDT" }) as never);

      await queryPreorderInfo(mockLogger, config, orderParams);

      expect(mockedNetwork.mock.calls[0][0]).not.toHaveProperty("timeout");
    });
  });

  describe("tradeInfo", () => {
    // Answered on mainnet on 2026-12-10.
    const order = {
      orderId: "bzsysb4q_33o0_xpqh_hy0w_159hduemlcf7",
      pledgeNum: 15000,
      salePledgeNum: 15000,
      freezePledgeNum: 0,
      orderStatus: "complete",
      pledgeTxIds: [
        { pledgeHash: "e0a4346e1191fbbbbb3497d86fdfd335411c09bd3276ad26a5e46ac2f39061d4" },
      ],
    };

    describe("that never completes", () => {
      beforeEach(() => jest.useFakeTimers());
      afterEach(() => jest.useRealTimers());

      it("rejects at its deadline, so the delivery check reads it again later", async () => {
        mockedNetwork.mockImplementationOnce(() => new Promise(() => {}));

        const error = tradeInfo(mockLogger, config, { orderId: order.orderId }).catch(
          (e: unknown) => e,
        );
        await jest.advanceTimersByTimeAsync(TRADE_INFO_TIMEOUT_MS);

        expect(await error).toMatchObject({ name: "TronifyApiError", rule: "requestDeadline" });
        expect(mockedNetwork.mock.calls[0][0].timeout).toBe(TRADE_INFO_TIMEOUT_MS);
        expect(jest.getTimerCount()).toBe(0);
      });
    });

    it("returns the order, asked for by its id alone", async () => {
      mockedNetwork.mockResolvedValueOnce(envelope(order) as never);

      await expect(tradeInfo(mockLogger, config, { orderId: order.orderId })).resolves.toEqual(
        order,
      );
      expect(mockedNetwork).toHaveBeenCalledWith(
        expect.objectContaining({
          method: "POST",
          url: `${TRONIFY_URL}/api/tronRent/tradeInfo`,
          data: { orderId: order.orderId },
        }),
      );
    });

    it.each([
      ["error 105", envelope(null, 105, "order does not exist")],
      ["an empty success", envelope({})],
      ["no data", envelope(null)],
      ["another order", envelope({ ...order, orderId: "order-2" })],
    ])("knows nothing of the order on %s", async (_label, answer) => {
      mockedNetwork.mockResolvedValueOnce(answer as never);

      await expect(
        tradeInfo(mockLogger, config, { orderId: order.orderId }),
      ).resolves.toBeUndefined();
    });

    it("rejects on any other error", async () => {
      mockedNetwork.mockResolvedValueOnce(envelope(null, 500, "busy") as never);

      await expect(tradeInfo(mockLogger, config, { orderId: order.orderId })).rejects.toMatchObject(
        { name: "TronifyApiError", resCode: 500 },
      );
    });
  });
});
