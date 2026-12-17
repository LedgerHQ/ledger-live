import { createSponsoredSendApi } from "@ledgerhq/coin-tron/api/index";
import { buildContext } from "../../bridge/generic-coin-framework/api/context";
import { createLocalTronSponsoredApi } from "./coinModuleApi";

jest.mock("@ledgerhq/coin-tron/api/index", () => ({
  createApi: jest.fn(),
  createSponsoredSendApi: jest.fn(),
}));
jest.mock("../../bridge/generic-coin-framework/api/context", () => ({
  buildContext: jest.fn(),
}));

const mockCreateSponsoredSendApi = createSponsoredSendApi as jest.Mock;
const mockBuildContext = buildContext as jest.Mock;

function mockTronSeam() {
  return {
    feeOptionId: "tronify",
    providerName: "Tronify",
    checkEligibility: jest.fn(),
    listFeeOptions: jest.fn(),
    estimateSponsoredFeeQuote: jest.fn(),
    buildEnergyRentRequest: jest.fn(),
    craftEnergyRentTransaction: jest.fn(),
    submitEnergyRentPayment: jest.fn(),
    getEnergyRentSignaturePayload: jest.fn(),
    buildSignedEnergyRentTransaction: jest.fn(),
    rentPayment: jest.fn(),
  };
}

describe("createLocalTronSponsoredApi", () => {
  beforeEach(() => jest.clearAllMocks());

  test("binds a Tron context for the currency and exposes the family's sponsored seam", () => {
    const context = { config: jest.fn() };
    const seam = mockTronSeam();
    mockBuildContext.mockReturnValue(context);
    mockCreateSponsoredSendApi.mockReturnValue(seam);

    const api = createLocalTronSponsoredApi("tron");

    expect(mockBuildContext).toHaveBeenCalledWith("tron");
    expect(mockCreateSponsoredSendApi).toHaveBeenCalledWith(context);
    expect(api.feeOptionId).toBe("tronify");
    expect(api.checkEligibility).toBe(seam.checkEligibility);
  });

  test("passes the fee option to every option-aware method", () => {
    const seam = mockTronSeam();
    mockCreateSponsoredSendApi.mockReturnValue(seam);
    const api = createLocalTronSponsoredApi("tron");
    const intent = { sender: "T-sender" };
    const request = { payerAddress: "T-sender" };
    const order = {
      orderId: "o-1",
      transaction: { txID: "t" },
      payCoinCode: "TRX",
      payCoinAmt: "1.5",
      paymentExpiresAt: 1,
    };

    api.estimateSponsoredFeeQuote(intent, "tronify-trx");
    api.buildEnergyRentRequest(intent, 5n, "tronify-trx", 7n);
    api.craftEnergyRentTransaction(request as never, "tronify-trx");
    api.rentPayment(order as never, "tronify-trx");

    expect(seam.estimateSponsoredFeeQuote).toHaveBeenCalledWith(intent, "tronify-trx");
    expect(seam.buildEnergyRentRequest).toHaveBeenCalledWith(intent, 5n, "tronify-trx", 7n);
    expect(seam.craftEnergyRentTransaction).toHaveBeenCalledWith(request, "tronify-trx");
    expect(seam.rentPayment).toHaveBeenCalledWith(
      { orderId: "o-1", transaction: { txID: "t" }, payCoinCode: "TRX", payCoinAmt: "1.5" },
      "tronify-trx",
    );
  });
});
