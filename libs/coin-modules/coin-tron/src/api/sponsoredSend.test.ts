import type { TransactionIntent } from "@ledgerhq/coin-module-framework/api/index";
import BigNumber from "bignumber.js";
import type { TronCoinConfig, TronContext } from "../config";
import {
  fetchTronAccount,
  fetchTronAccountOrFail,
  getChainParameters,
  getLastBlock,
  getTronAccountNetwork,
  triggerConstantContract,
} from "../network";
import { decode58Check } from "../network/format";
import { addTronRentRecord, queryPreorderInfo } from "../network/tronify";
import type { QueryPreorderInfoData } from "../network/tronify/types";
import type { EnergyRentOrder, EnergyRentRequest } from "../logic/energyRent";
import type { TronMemo, TronTxData } from "../types";
import {
  TRONIFY_FEE_OPTION_ID,
  TRONIFY_TRX_FEE_OPTION_ID,
  createApi,
  createSponsoredSendApi,
} from ".";

jest.mock("../network", () => ({
  ...jest.requireActual("../network"),
  fetchTronAccount: jest.fn(),
  fetchTronAccountOrFail: jest.fn(),
  getChainParameters: jest.fn(),
  getLastBlock: jest.fn(),
  getTronAccountNetwork: jest.fn(),
  triggerConstantContract: jest.fn(),
}));

jest.mock("../network/tronify", () => ({
  ...jest.requireActual("../network/tronify"),
  addTronRentRecord: jest.fn(),
  queryPreorderInfo: jest.fn(),
}));

const mockQuote = jest.mocked(queryPreorderInfo);
const mockOrder = jest.mocked(addTronRentRecord);
const mockSimulation = jest.mocked(triggerConstantContract);

const SENDER = "TF17BgPaZYbz8oxbjhriubPDsA7ArKoLX3";
const ENERGY_USED = 31_895;

const sendUsdt: TransactionIntent<TronMemo, TronTxData> = {
  intentType: "transaction",
  type: "send",
  sender: SENDER,
  recipient: "TJRabPrwbZy45sbavfcjinPJC18kjpRTv8",
  amount: 1000n,
  asset: { type: "trc20", assetReference: "TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t" },
  data: { type: "tron" },
};

const contextWith = (trxPaymentEnabled?: boolean) => ({
  logger: jest.fn(),
  config: jest.fn<Promise<TronCoinConfig>, []>().mockResolvedValue({
    status: { type: "active" },
    explorer: { url: "https://tron.coin.ledger.com" },
    energyRent: {
      provider: "tronify",
      tronify: {
        url: "https://open.tronify.io",
        sourceFlag: "ledger",
        paymentAddresses: ["TDii6vao7xyWg2rKPbCPWVRpSmne8xcqYx"],
        trxPaymentEnabled,
      },
    },
  } as unknown as TronCoinConfig),
});

const trxQuote = { pledgeNum: ENERGY_USED, pledgeTrxNum: "4.225" } as QueryPreorderInfoData;
const usdtQuote = { ...trxQuote, payCoinCode: "USDT", payCoinAmt: "3.2" };

const PAYEE = decode58Check("TDii6vao7xyWg2rKPbCPWVRpSmne8xcqYx");
const ORDERED_AT = 1_796_851_308_000;

const TRX_RENT = 4_225_000n;
// 270 bytes for the rent payment and 350 for the transfer, at 1000 sun per byte.
const NETWORK_FEES = { rentPayment: 270_000n, transfer: 350_000n };

const requestPaidIn = (payCoin: "USDT" | "TRX"): EnergyRentRequest => ({
  payerAddress: SENDER,
  receiverAddress: SENDER,
  payCoin,
  energy: BigInt(ENERGY_USED),
  rentedEnergy: BigInt(ENERGY_USED),
  durationSeconds: 600,
  maxPayCoinAmt: "5",
  maxPayCoinCode: payCoin,
});

// A real Tronify order: 3.21058 USDT to the listed payee.
const USDT_PAYER = "TGZWHs5PSSkg5o1jEqBEGoVmKByKqko7NM";
const USDT_PAYMENT_EXPIRES_AT = 1_791_316_578_000;
const usdtOrder = {
  orderId: "order-1",
  payCoinCode: "USDT",
  payCoinAmt: "3.21058",
  transaction: {
    visible: false,
    txID: "9874858467647a4cc73fcc1f769f42772a6de8481d2b46a7a28ea3f88c49e283",
    raw_data: {},
    raw_data_hex:
      "0a02b37a2208789ad66574cb328e40d09da79691345aae01081f12a9010a31747970652e676f6f676c65617069732e636f6d2f70726f746f636f6c2e54726967676572536d617274436f6e747261637412740a1541484d54851263295961c3650e11e55f009425a4e7121541a614f803b6fd780986a42c78ec9c7f77e6ded13c2244a9059cbb00000000000000000000000029228e5d382b7a2c2a0dbc05e6d6507f4dbb3bbe000000000000000000000000000000000000000000000000000000000030fd5470c4b091969134900180c2d72f",
  },
};

const TRX_PAYMENT_EXPIRES_AT = 1_796_851_635_000;
const realTrxOrder = {
  orderId: "order-2",
  pledgeNum: 15_000,
  pledgeTrxNum: "1.535",
  transaction: {
    visible: false,
    txID: "d512620457fe402aff8d103ad990782850a9617f58fc2c7d222c719b78efbb3d",
    raw_data: {},
    raw_data_hex:
      "0a02d825220899dc85f7b04269a340b8a6d0e5a5345a67080112630a2d747970652e676f6f676c65617069732e636f6d2f70726f746f636f6c2e5472616e73666572436f6e747261637412320a1541484d54851263295961c3650e11e55f009425a4e712154129228e5d382b7a2c2a0dbc05e6d6507f4dbb3bbe1898d85d70d9c2bae5a534",
  },
};

const orderPaidIn = (payCoinCode: string): EnergyRentOrder => ({
  orderId: "order-1",
  transaction: { visible: false, txID: "ab", raw_data: {}, raw_data_hex: "cd" },
  payCoinCode,
  payCoinAmt: "1.5",
});

beforeEach(() => {
  jest.clearAllMocks();
  jest.mocked(getTronAccountNetwork).mockResolvedValue({
    family: "tron",
    freeNetUsed: new BigNumber(0),
    freeNetLimit: new BigNumber(0),
    netUsed: new BigNumber(0),
    netLimit: new BigNumber(0),
    energyUsed: new BigNumber(0),
    energyLimit: new BigNumber(0),
  });
  jest.mocked(getChainParameters).mockResolvedValue({
    energyFee: 210,
    transactionFee: 1000,
    createAccountFee: 100_000,
    createNewAccountFeeInSystemContract: 1_000_000,
    memoFee: 1_000_000,
  });
  jest
    .mocked(fetchTronAccountOrFail)
    .mockResolvedValue([{ address: SENDER, balance: 50_000_000, trc20: [] }]);
  jest.mocked(getLastBlock).mockResolvedValue({
    height: 88_725_570,
    hash: "head",
    time: new Date(ORDERED_AT),
  });
  mockSimulation.mockResolvedValue({ energy_used: ENERGY_USED });
  mockQuote.mockImplementation(async (_logger, _config, params) =>
    params.extraTrxNum === undefined ? trxQuote : usdtQuote,
  );
});

const estimate = (context: TronContext) =>
  createApi().estimateFees(context, sendUsdt, {
    feeOption: { feeOptionId: TRONIFY_TRX_FEE_OPTION_ID },
  });
const sponsoredQuote = (context: TronContext) =>
  createSponsoredSendApi(context).estimateSponsoredFeeQuote(sendUsdt, TRONIFY_TRX_FEE_OPTION_ID);

describe("estimateFees with the TRX option", () => {
  it("returns the rent plus what both transactions burn", async () => {
    await expect(estimate(contextWith(true))).resolves.toMatchObject({
      value: TRX_RENT + NETWORK_FEES.rentPayment + NETWORK_FEES.transfer,
      parameters: { rentPaymentNetworkFee: "270000", transferNetworkFee: "350000" },
    });
  });
});

describe.each([
  ["estimateFees", estimate],
  ["estimateSponsoredFeeQuote", sponsoredQuote],
])("%s with the TRX option and no TRX price to give", (_method, price) => {
  it("fails while the TRX switch is off, without asking for a price", async () => {
    await expect(price(contextWith())).rejects.toMatchObject({
      name: "EnergyRentProviderNotConfigured",
    });
    expect(mockQuote).not.toHaveBeenCalled();
  });

  it.each([
    ["no TRX price", { ...trxQuote, pledgeTrxNum: undefined }],
    ["a USDT price", usdtQuote],
  ])("fails when Tronify answers with %s", async (_label, answer) => {
    mockQuote.mockResolvedValue(answer as QueryPreorderInfoData);

    await expect(price(contextWith(true))).rejects.toMatchObject({ name: "TronifyApiError" });
    expect(mockQuote).toHaveBeenCalledTimes(1);
  });
});

describe("createSponsoredSendApi with the TRX option", () => {
  it("quotes the rent alone, with the network fees beside it", async () => {
    await expect(sponsoredQuote(contextWith(true))).resolves.toMatchObject({
      feeAsset: { type: "native" },
      value: TRX_RENT,
      networkFees: NETWORK_FEES,
    });
  });

  it("builds a request paid in TRX", async () => {
    const seam = createSponsoredSendApi(contextWith(true));

    await expect(
      seam.buildEnergyRentRequest(sendUsdt, TRX_RENT, TRONIFY_TRX_FEE_OPTION_ID),
    ).resolves.toMatchObject({ payCoin: "TRX", maxPayCoinCode: "TRX" });
  });

  it("builds no request while the TRX switch is off", async () => {
    const seam = createSponsoredSendApi(contextWith(false));

    await expect(
      seam.buildEnergyRentRequest(sendUsdt, TRX_RENT, TRONIFY_TRX_FEE_OPTION_ID),
    ).rejects.toMatchObject({ name: "EnergyRentProviderNotConfigured" });
    expect(mockSimulation).not.toHaveBeenCalled();
  });

  it("creates no order while the TRX switch is off", async () => {
    const seam = createSponsoredSendApi(contextWith(false));

    await expect(
      seam.craftEnergyRentTransaction(requestPaidIn("TRX"), TRONIFY_TRX_FEE_OPTION_ID),
    ).rejects.toMatchObject({ name: "EnergyRentProviderNotConfigured" });
    expect(getLastBlock).not.toHaveBeenCalled();
    expect(mockOrder).not.toHaveBeenCalled();
  });

  it("returns a signable order paid in TRX", async () => {
    const now = jest.spyOn(Date, "now").mockReturnValue(TRX_PAYMENT_EXPIRES_AT - 60_000);
    mockOrder.mockResolvedValueOnce(realTrxOrder as never);
    jest
      .mocked(fetchTronAccount)
      .mockImplementation(async (_logger, _config, address) => [
        { address: decode58Check(address).toLowerCase(), trc20: [] },
      ]);

    try {
      await expect(
        createSponsoredSendApi(contextWith(true)).craftEnergyRentTransaction(
          { ...requestPaidIn("TRX"), payerAddress: USDT_PAYER },
          TRONIFY_TRX_FEE_OPTION_ID,
        ),
      ).resolves.toEqual({
        orderId: "order-2",
        transaction: realTrxOrder.transaction,
        payCoinCode: "TRX",
        payCoinAmt: "1.535",
        paymentExpiresAt: TRX_PAYMENT_EXPIRES_AT,
        delivery: {
          orderedAt: ORDERED_AT,
          expectedEnergy: BigInt(ENERGY_USED),
          rentalSeconds: 600,
          paymentExpiresAt: TRX_PAYMENT_EXPIRES_AT,
          payment: { payCoin: "TRX", payee: PAYEE, amount: 1_535_000n },
        },
      });
    } finally {
      now.mockRestore();
    }
  });

  it.each(["TRX", "trx"])("accounts for an existing order paid in %s", payCoinCode => {
    const context = contextWith(false);

    expect(
      createSponsoredSendApi(context).rentPayment(
        orderPaidIn(payCoinCode),
        TRONIFY_TRX_FEE_OPTION_ID,
      ),
    ).toMatchObject({ asset: { type: "native" }, amount: 1_500_000n });
    expect(context.config).not.toHaveBeenCalled();
  });
});

describe("createSponsoredSendApi without a fee option id", () => {
  it("quotes and accounts for a rent paid in USDT, with the TRX switch on", async () => {
    const seam = createSponsoredSendApi(contextWith(true));

    await expect(seam.estimateSponsoredFeeQuote(sendUsdt)).resolves.toMatchObject({
      feeAsset: { type: "trc20" },
      value: 3_200_000n,
    });
    expect(seam.rentPayment(orderPaidIn("usdt"))).toMatchObject({
      asset: { type: "trc20" },
      amount: 1_500_000n,
    });
  });
});

describe("createSponsoredSendApi ordering in USDT", () => {
  it.each([undefined, TRONIFY_FEE_OPTION_ID])(
    "returns a signable order for option %p",
    async id => {
      const now = jest.spyOn(Date, "now").mockReturnValue(USDT_PAYMENT_EXPIRES_AT - 60_000);
      mockOrder.mockResolvedValueOnce(usdtOrder);
      mockQuote.mockResolvedValue({ ...usdtQuote, pledgeNum: 2 * ENERGY_USED });

      try {
        await expect(
          createSponsoredSendApi(contextWith(true)).craftEnergyRentTransaction(
            { ...requestPaidIn("USDT"), payerAddress: USDT_PAYER, extraTrx: 0.8 },
            id,
          ),
        ).resolves.toEqual({
          ...usdtOrder,
          paymentExpiresAt: USDT_PAYMENT_EXPIRES_AT,
          delivery: {
            orderedAt: ORDERED_AT,
            expectedEnergy: BigInt(2 * ENERGY_USED),
            rentalSeconds: 600,
            paymentExpiresAt: USDT_PAYMENT_EXPIRES_AT,
            payment: { payCoin: "USDT", payee: PAYEE, amount: 3_210_580n },
          },
        });
      } finally {
        now.mockRestore();
      }
      expect(mockOrder.mock.calls.map(([, , params]) => params)).toStrictEqual([
        {
          fromAddress: USDT_PAYER,
          pledgeAddress: SENDER,
          pledgeNum: ENERGY_USED,
          extraTrxNum: "0.8",
          pledgeDay: "0",
          pledgeHour: "0",
          pledgeMinute: "10",
        },
      ]);
    },
  );
});

describe("createSponsoredSendApi given the wrong option", () => {
  it.each(["standard", "unknown", "toString", "", null])(
    "refuses %p before reading the config",
    async id => {
      const context = contextWith(true);
      const seam = createSponsoredSendApi(context);
      const feeOptionId = id as string;
      const refusal = { name: "EnergyRentUnsupportedIntent" };

      await expect(seam.estimateSponsoredFeeQuote(sendUsdt, feeOptionId)).rejects.toMatchObject(
        refusal,
      );
      await expect(
        seam.buildEnergyRentRequest(sendUsdt, TRX_RENT, feeOptionId),
      ).rejects.toMatchObject(refusal);
      await expect(
        seam.craftEnergyRentTransaction(requestPaidIn("USDT"), feeOptionId),
      ).rejects.toMatchObject(refusal);
      expect(() => seam.rentPayment(orderPaidIn("USDT"), feeOptionId)).toThrow(
        expect.objectContaining(refusal),
      );
      expect(context.config).not.toHaveBeenCalled();
    },
  );

  it.each([
    ["USDT", TRONIFY_TRX_FEE_OPTION_ID],
    ["TRX", TRONIFY_FEE_OPTION_ID],
    ["TRX", undefined],
  ] as const)("refuses a request and an order paid in %s for option %s", async (payCoin, id) => {
    const context = contextWith(true);
    const seam = createSponsoredSendApi(context);
    const refusal = { name: "TronifyApiError", rule: "payCoin" };

    await expect(seam.craftEnergyRentTransaction(requestPaidIn(payCoin), id)).rejects.toMatchObject(
      refusal,
    );
    expect(() => seam.rentPayment(orderPaidIn(payCoin), id)).toThrow(
      expect.objectContaining(refusal),
    );
    expect(context.config).not.toHaveBeenCalled();
  });
});
