import type { Logger } from "@ledgerhq/coin-module-framework/config";
import BigNumber from "bignumber.js";
import { type TronCoinConfig } from "../../config";
import {
  addTronRentRecord,
  checkEligibility,
  myPayOrder,
  queryPreorderInfo,
  uploadHash,
} from "../../network/tronify";
import { decode58Check } from "../../network/format";
import {
  ENERGY_RENT_PAYMENT_MAX_EXPIRY_MS,
  ENERGY_RENT_POLL_INTERVAL_MS,
  ENERGY_RENT_POLL_TIMEOUT_MS,
} from "../constants";
import { decodeTransaction, isCanonicalTriggerSmartContractTx } from "../utils";
import {
  EnergyDelegationTimeoutError,
  EnergyDeliveryAbortedError,
  EnergyRentProviderNotConfigured,
  TronifyApiError,
} from "../../types/errors";
import {
  awaitEnergyDelivery,
  awaitEnergyDeliveryWith,
  broadcastEnergyRentTransaction,
  checkEnergyRentEligibility,
  classifyRentOrderError,
  craftEnergyRentTransaction,
  getEnergyProvider,
  getEnergyRentQuote,
  getEnergyRentStatus,
  isEnergyDeliveredOnChain,
  type EnergyRentStatus,
} from "./index";
import { fetchTronAccount, getTronAccountNetwork } from "../../network";

jest.mock("../../network/tronify", () => ({
  // Keep the real getTronifyConfig so the configuration gate is exercised for real.
  ...jest.requireActual("../../network/tronify"),
  queryPreorderInfo: jest.fn(),
  addTronRentRecord: jest.fn(),
  uploadHash: jest.fn(),
  myPayOrder: jest.fn(),
  checkEligibility: jest.fn(),
}));

// Mocked so tests can drive the decoded shape without constructing real TRON tx bytes.
jest.mock("../utils", () => ({
  ...jest.requireActual("../utils"),
  decodeTransaction: jest.fn(),
  isCanonicalTriggerSmartContractTx: jest.fn(),
}));

jest.mock("../../network", () => ({
  ...jest.requireActual("../../network"),
  fetchTronAccount: jest.fn(),
  getTronAccountNetwork: jest.fn(),
}));

const mockedGetTronAccountNetwork = getTronAccountNetwork as jest.MockedFunction<
  typeof getTronAccountNetwork
>;
const mockedFetchTronAccount = jest.mocked(fetchTronAccount);

const mockedQueryPreorderInfo = queryPreorderInfo as jest.MockedFunction<typeof queryPreorderInfo>;
const mockedAddTronRentRecord = addTronRentRecord as jest.MockedFunction<typeof addTronRentRecord>;
const mockedCheckEligibility = checkEligibility as jest.MockedFunction<typeof checkEligibility>;
const mockedUploadHash = uploadHash as jest.MockedFunction<typeof uploadHash>;
const mockedMyPayOrder = myPayOrder as jest.MockedFunction<typeof myPayOrder>;
const mockedDecodeTransaction = decodeTransaction as jest.MockedFunction<typeof decodeTransaction>;
const mockedIsCanonical = jest.mocked(isCanonicalTriggerSmartContractTx);

const mockLogger: Logger = jest.fn();

const purchaseOrder = (overrides: Record<string, unknown>) => ({
  orderId: "order-1",
  fromAddress: request.payerAddress,
  pledgeAddress: request.receiverAddress,
  pledgeNum: 32000,
  salePledgeNum: 0,
  freezePledgeNum: 0,
  leftPledgeNum: 32000,
  orderPrice: "110",
  orderType: "ENERGY",
  pledgeDay: "0",
  orderStatus: "wait_sale",
  createTime: "2026-07-30 10:00:00",
  ...overrides,
});

// The first addresses Tronify's docs list; its payments go to each in turn.
const TRONIFY_PAYEES = [
  "TDii6vao7xyWg2rKPbCPWVRpSmne8xcqYx",
  "TPyiQrP19oaLu5bQcn1UJDuRqvZAJvYqjQ",
  "TWXcJPJhtdVWNiLRU5b4iVL2wJXdiJ3Bmj",
];

const tronifyConfig = (tronify: Record<string, unknown> = {}): TronCoinConfig =>
  ({
    status: { type: "active" },
    name: "Tron",
    unit: { name: "TRX", code: "TRX", magnitude: 6 },
    explorer: { url: "https://tron.coin.ledger.com" },
    energyRent: {
      provider: "tronify",
      tronify: {
        url: "https://open.tronify.io",
        sourceFlag: "ll",
        paymentAddresses: TRONIFY_PAYEES,
        ...tronify,
      },
    },
  }) as unknown as TronCoinConfig;

const request = {
  payerAddress: "TKghVbeEzvrV8GLK3YE1gRrjVHSf8rGB6k",
  receiverAddress: "TPswDDCAWhJAZGdHPidFg5nEf8TkNToDX1",
  payCoin: "USDT" as const,
  energy: 32000n,
  rentedEnergy: 32000n,
  durationSeconds: 600,
  maxPayCoinAmt: "5",
  maxPayCoinCode: "USDT",
};

// What Tronify answered on mainnet on 2026-12-09 to a quote and an order sent without `extraTrxNum`.
const TRX_RENT = {
  fromAddress: "TGZWHs5PSSkg5o1jEqBEGoVmKByKqko7NM",
  pledgeAddress: "TGZWHs5PSSkg5o1jEqBEGoVmKByKqko7NM",
  pledgeDay: "0",
  pledgeHour: "0",
  pledgeMinute: "10",
  source: "LedgerWallet",
  orderType: "ENERGY",
  orderPrice: 65,
  pledgeNum: 15000,
  pledgeTrxNum: "1.535",
};
const TRX_QUOTE = { ...TRX_RENT, usdtModeAvailable: true, transferTrxFee: 0 };
const TRX_ORDER = {
  ...TRX_RENT,
  orderId: "bzsysb4q_33o0_xpqh_hy0w_159hduemlcf7",
  transaction: {
    visible: false,
    txID: "d512620457fe402aff8d103ad990782850a9617f58fc2c7d222c719b78efbb3d",
    raw_data: {},
    raw_data_hex:
      "0a02d825220899dc85f7b04269a340b8a6d0e5a5345a67080112630a2d747970652e676f6f676c65617069732e636f6d2f70726f746f636f6c2e5472616e73666572436f6e747261637412320a1541484d54851263295961c3650e11e55f009425a4e712154129228e5d382b7a2c2a0dbc05e6d6507f4dbb3bbe1898d85d70d9c2bae5a534",
  },
};
const trxRequest = {
  payerAddress: "TGZWHs5PSSkg5o1jEqBEGoVmKByKqko7NM",
  receiverAddress: "TGZWHs5PSSkg5o1jEqBEGoVmKByKqko7NM",
  payCoin: "TRX" as const,
  energy: 14000n,
  rentedEnergy: 15000n,
  durationSeconds: 600,
  maxPayCoinAmt: "1.61",
  maxPayCoinCode: "TRX",
};
const TRX_ORDER_PARAMS = {
  fromAddress: "TGZWHs5PSSkg5o1jEqBEGoVmKByKqko7NM",
  pledgeAddress: "TGZWHs5PSSkg5o1jEqBEGoVmKByKqko7NM",
  pledgeNum: 15000,
  pledgeDay: "0",
  pledgeHour: "0",
  pledgeMinute: "10",
};

// A Tron txID is sha256(raw_data): hardcoded as a matching pair (not derived) so a wrong production
// hash breaks these fixtures instead of silently tracking it.
const SIGNABLE_RAW_DATA_HEX = "abcd";
const SIGNABLE_TX_ID = "123d4c7ef2d1600a1b3a0f6addc60a10f05a3495c9409f2ecbf4cc095d000a6b";

const USDT_CONTRACT_HEX = decode58Check("TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t");
const RECIPIENT_HEX = decode58Check(TRONIFY_PAYEES[0]);
const UNLISTED_RECIPIENT_HEX = decode58Check(request.receiverAddress);
const TRON_ADDRESS_WORD = "0".repeat(22) + RECIPIENT_HEX;
const EVM_ADDRESS_WORD = "0".repeat(24) + RECIPIENT_HEX.slice(2);
const transferData = (amount: number, addressWord = TRON_ADDRESS_WORD) =>
  "a9059cbb" + addressWord + amount.toString(16).padStart(64, "0");
// What the default `orderCosting("1.0")` order charges, in USDT base units.
const ONE_USDT = 1_000_000;

const decodedTrc20Payment = ({
  type = "TriggerSmartContract",
  contracts = 1,
  fee_limit,
  expiration = Date.now() + 60_000,
  raw = {},
  Permission_id,
  ...value
}: {
  type?: string;
  contracts?: number;
  fee_limit?: number;
  expiration?: number | null;
  raw?: Record<string, unknown>;
  Permission_id?: number;
  owner_address?: string;
  contract_address?: string;
  data?: string;
  call_value?: number;
  call_token_value?: number;
  token_id?: number;
} = {}) => {
  const contract = {
    type,
    ...(Permission_id === undefined ? {} : { Permission_id }),
    parameter: {
      value: {
        owner_address: decode58Check(request.payerAddress),
        contract_address: USDT_CONTRACT_HEX,
        data: transferData(ONE_USDT),
        ...value,
      },
    },
  };
  return {
    txID: "abc",
    raw_data_hex: "abcd",
    raw_data: {
      contract: Array.from({ length: contracts }, () => contract),
      ...(fee_limit === undefined ? {} : { fee_limit }),
      ...(expiration === null ? {} : { expiration }),
      ...raw,
    },
  };
};

// Rent payments of real Tronify orders. Their txIDs are sha256(raw_data_hex).
const TRONIFY_PAYMENTS = [
  // Broadcast on 2026-06-05.
  {
    payer: "TYVnihygBiy6ZY4vYNzAcK9yMvAmYPhuVq",
    payee: TRONIFY_PAYEES[0],
    payCoinAmt: "3.32733",
    rawDataHex:
      "0a028ed022087280df3dd121c50c40b0b4cfd1e9335aae01081f12a9010a31747970652e676f6f676c65617069732e636f6d2f70726f746f636f6c2e54726967676572536d617274436f6e747261637412740a1541f71b647cb5b87f7393217111d80a909c2f7e1650121541a614f803b6fd780986a42c78ec9c7f77e6ded13c2244a9059cbb00000000000000000000000029228e5d382b7a2c2a0dbc05e6d6507f4dbb3bbe000000000000000000000000000000000000000000000000000000000032c56270b092bac0e933900180c2d72f",
    txId: "26eea5f6072fdd5024596e2cbf9ea60653b996b813ab314eb8b66b44402caf80",
  },
  // Three unpaid orders built for the `ledger-live` sourceFlag on 2026-10-06, minutes apart: each
  // pays the next listed address.
  {
    payer: "TGZWHs5PSSkg5o1jEqBEGoVmKByKqko7NM",
    payee: TRONIFY_PAYEES[0],
    payCoinAmt: "3.21058",
    rawDataHex:
      "0a02b37a2208789ad66574cb328e40d09da79691345aae01081f12a9010a31747970652e676f6f676c65617069732e636f6d2f70726f746f636f6c2e54726967676572536d617274436f6e747261637412740a1541484d54851263295961c3650e11e55f009425a4e7121541a614f803b6fd780986a42c78ec9c7f77e6ded13c2244a9059cbb00000000000000000000000029228e5d382b7a2c2a0dbc05e6d6507f4dbb3bbe000000000000000000000000000000000000000000000000000000000030fd5470c4b091969134900180c2d72f",
    txId: "9874858467647a4cc73fcc1f769f42772a6de8481d2b46a7a28ea3f88c49e283",
  },
  {
    payer: "TGZWHs5PSSkg5o1jEqBEGoVmKByKqko7NM",
    payee: TRONIFY_PAYEES[1],
    payCoinAmt: "3.21058",
    rawDataHex:
      "0a02b3b622080c75eb4b49588b4740f09bb29691345aae01081f12a9010a31747970652e676f6f676c65617069732e636f6d2f70726f746f636f6c2e54726967676572536d617274436f6e747261637412740a1541484d54851263295961c3650e11e55f009425a4e7121541a614f803b6fd780986a42c78ec9c7f77e6ded13c2244a9059cbb00000000000000000000000099aa4fb789b27f45c9c5293260f922dda046014b000000000000000000000000000000000000000000000000000000000030fd5470b1a39c969134900180c2d72f",
    txId: "c7c3922745790834dc65ec03743b973986ae7c64fa2f6219620b02fdb07cd927",
  },
  {
    payer: "TGZWHs5PSSkg5o1jEqBEGoVmKByKqko7NM",
    payee: TRONIFY_PAYEES[2],
    payCoinAmt: "3.21058",
    rawDataHex:
      "0a02b4172208657134570083242540a8fdc39691345aae01081f12a9010a31747970652e676f6f676c65617069732e636f6d2f70726f746f636f6c2e54726967676572536d617274436f6e747261637412740a1541484d54851263295961c3650e11e55f009425a4e7121541a614f803b6fd780986a42c78ec9c7f77e6ded13c2244a9059cbb000000000000000000000000e18346770a4409732b63e57abe70d347114e49bc000000000000000000000000000000000000000000000000000000000030fd5470ef88ae969134900180c2d72f",
    txId: "cf82b9d18d4572ffe9a16c5575426d0a3880063ebd80dedcfecf0ae98bb88a4a",
  },
];

// The June payment with an unknown field (99) appended, and re-encoded with a "hi" memo.
const JUNE_PAYMENT_PADDED = {
  rawDataHex: TRONIFY_PAYMENTS[0].rawDataHex + "9a060400000000",
  txId: "bcbef99ebbd6dc638c48668262196ffa77e8718eb59f502eff78cfcfed18e906",
};
const JUNE_PAYMENT_WITH_MEMO = {
  rawDataHex:
    "0a028ed022087280df3dd121c50c40b0b4cfd1e933520268695aae01081f12a9010a31747970652e676f6f676c65617069732e636f6d2f70726f746f636f6c2e54726967676572536d617274436f6e747261637412740a1541f71b647cb5b87f7393217111d80a909c2f7e1650121541a614f803b6fd780986a42c78ec9c7f77e6ded13c2244a9059cbb00000000000000000000000029228e5d382b7a2c2a0dbc05e6d6507f4dbb3bbe000000000000000000000000000000000000000000000000000000000032c56270b092bac0e933900180c2d72f",
  txId: "4f4fccd124a0398402e445c8b89bf2c24c7ac562b53275abf0e6937c43ce6a2d",
};

// A protobuf-encoded USDT TX-A built locally from `request.payerAddress`: 3.2 USDT to an address
// Tronify does not list, in the TRON-form address word, fee_limit 50_000_000.
const USDT_PAYMENT_RAW_DATA_HEX =
  "0a02054a22089334553fd5c2cb624098abbfbfd4325aae01081f12a9010a31747970652e676f6f676c65617069732e636f6d2f70726f746f636f6c2e54726967676572536d617274436f6e747261637412740a15416a91f86fc9b7e98b01a9d9141db61aed6f389b9e121541a614f803b6fd780986a42c78ec9c7f77e6ded13c2244a9059cbb00000000000000000000004198927ffb9f554dc4a453c64b2e553a02d6df514b000000000000000000000000000000000000000000000000000000000030d400708de6bbbfd432900180e1eb17";
const USDT_PAYMENT_TX_ID = "14b7ff42f5c7092f81969cbee27a214bfd9de7ad1ff16acbfdc9471df5f90476";

const refusal = (rule: string) => ({ name: "TronifyApiError", rule });

describe("energyRent provider switch", () => {
  let config: TronCoinConfig;
  const trxConfig = tronifyConfig({ trxPaymentEnabled: true });

  beforeEach(() => {
    jest.clearAllMocks();
    // Drops a queued once-value a test left unconsumed by rejecting before reaching it.
    mockedAddTronRentRecord.mockReset();
    mockedDecodeTransaction.mockReset();
    mockedIsCanonical.mockReset();
    config = tronifyConfig();
    mockedDecodeTransaction.mockResolvedValue(decodedTrc20Payment());
    mockedIsCanonical.mockReturnValue(true);
  });

  describe("getEnergyProvider", () => {
    it("returns the tronify provider when selected", () => {
      expect(getEnergyProvider(config).id).toBe("tronify");
    });

    it("throws when no provider is configured", () => {
      config = {
        status: { type: "active" },
        explorer: { url: "https://tron.coin.ledger.com" },
      } as unknown as TronCoinConfig;
      expect(() => getEnergyProvider(config)).toThrow(EnergyRentProviderNotConfigured);
    });

    it.each([
      ["the tronify settings are absent", undefined],
      ["the tronify settings are empty", {}],
      ["the url is missing", { sourceFlag: "ll" }],
      ["the sourceFlag is missing", { url: "https://open.tronify.io" }],
    ])("throws when %s", (_label, tronify) => {
      config = {
        status: { type: "active" },
        explorer: { url: "https://tron.coin.ledger.com" },
        energyRent: { provider: "tronify", tronify },
      } as unknown as TronCoinConfig;
      expect(() => getEnergyProvider(config)).toThrow(EnergyRentProviderNotConfigured);
    });
  });

  describe("getEnergyRentQuote", () => {
    it("maps the Tronify quote to a provider-agnostic quote", async () => {
      mockedQueryPreorderInfo.mockResolvedValueOnce({
        pledgeNum: 32000,
        payCoinCode: "USDT",
        payCoinAmt: "3.124527",
        purchaseEnergyFee: "2.727422",
        purchaseTRXFee: "0.397105",
        purchaseBandwidthFee: "0",
        activeAccountFee: "0",
      } as never);

      const quote = await getEnergyRentQuote(mockLogger, config, request);

      expect(quote).toEqual({
        energy: 32000n,
        durationSeconds: 600,
        payCoinCode: "USDT",
        payCoinAmt: "3.124527",
        fees: { energy: "2.727422", trx: "0.397105", bandwidth: "0", activateAccount: "0" },
      });
    });

    it("rounds a duration up to the next window Tronify sells and reports it back", async () => {
      mockedQueryPreorderInfo.mockResolvedValueOnce({ pledgeNum: 32000 } as never);

      // 2h is not a window Tronify sells — it must be quoted (and priced) as the 3h one.
      const quote = await getEnergyRentQuote(mockLogger, config, {
        ...request,
        durationSeconds: 2 * 3600,
      });

      expect(quote.durationSeconds).toBe(3 * 3600);
      expect(mockedQueryPreorderInfo).toHaveBeenCalledWith(
        mockLogger,
        config,
        expect.objectContaining({ pledgeDay: "0", pledgeHour: "3", pledgeMinute: "0" }),
      );
    });

    it("should quote the 1-hour window when the duration is past 10 minutes and within the hour", async () => {
      mockedQueryPreorderInfo.mockResolvedValueOnce({ pledgeNum: 32000 } as never);

      const quote = await getEnergyRentQuote(mockLogger, config, {
        ...request,
        durationSeconds: 30 * 60,
      });

      expect(quote.durationSeconds).toBe(3600);
      expect(mockedQueryPreorderInfo).toHaveBeenCalledWith(
        mockLogger,
        config,
        expect.objectContaining({ pledgeDay: "0", pledgeHour: "1", pledgeMinute: "0" }),
      );
    });

    it("maps a 10-minute duration to the fastTrade window and defaults extraTrxNum to 0", async () => {
      mockedQueryPreorderInfo.mockResolvedValueOnce({ pledgeNum: 32000 } as never);

      await getEnergyRentQuote(mockLogger, config, request);

      expect(mockedQueryPreorderInfo).toHaveBeenCalledWith(mockLogger, config, {
        fromAddress: request.payerAddress,
        pledgeAddress: request.receiverAddress,
        pledgeNum: 32000,
        extraTrxNum: "0",
        pledgeDay: "0",
        pledgeHour: "0",
        pledgeMinute: "10",
      });
    });

    it("rounds a duration past the hour windows up to whole days, capped at Tronify's 30", async () => {
      mockedQueryPreorderInfo.mockResolvedValueOnce({ pledgeNum: 32000 } as never);

      const quote = await getEnergyRentQuote(mockLogger, config, {
        ...request,
        durationSeconds: 40 * 86_400,
      });

      expect(quote.durationSeconds).toBe(30 * 86_400);
      expect(mockedQueryPreorderInfo).toHaveBeenCalledWith(
        mockLogger,
        config,
        expect.objectContaining({ pledgeDay: "30", pledgeHour: "0", pledgeMinute: "0" }),
      );
    });

    it("rounds a sub-day duration past 3h up to a single day", async () => {
      mockedQueryPreorderInfo.mockResolvedValueOnce({ pledgeNum: 32000 } as never);

      const quote = await getEnergyRentQuote(mockLogger, config, {
        ...request,
        durationSeconds: 4 * 3600,
      });

      expect(quote.durationSeconds).toBe(86_400);
      expect(mockedQueryPreorderInfo).toHaveBeenCalledWith(
        mockLogger,
        config,
        expect.objectContaining({ pledgeDay: "1", pledgeHour: "0", pledgeMinute: "0" }),
      );
    });

    it("forwards extraTrx as a string", async () => {
      mockedQueryPreorderInfo.mockResolvedValueOnce({ pledgeNum: 1 } as never);

      await getEnergyRentQuote(mockLogger, config, { ...request, extraTrx: 0.8 });

      expect(mockedQueryPreorderInfo).toHaveBeenCalledWith(
        mockLogger,
        config,
        expect.objectContaining({ extraTrxNum: "0.8" }),
      );
    });

    it("leaves extraTrxNum out of a TRX quote, even with a top-up set, and reads its price from pledgeTrxNum", async () => {
      mockedQueryPreorderInfo.mockResolvedValueOnce(TRX_QUOTE);

      const quote = await getEnergyRentQuote(mockLogger, trxConfig, {
        ...trxRequest,
        extraTrx: 0.8,
      });

      expect(mockedQueryPreorderInfo.mock.calls[0][2]).toStrictEqual(TRX_ORDER_PARAMS);
      expect(quote).toEqual({
        energy: 15000n,
        durationSeconds: 600,
        payCoinCode: "TRX",
        payCoinAmt: "1.535",
        fees: {},
      });
    });

    it.each([
      ["null coin fields", { payCoinCode: null, payCoinAmt: null }, "TRX"],
      ["TRX named, with another amount", { payCoinCode: "TRX", payCoinAmt: "9" }, "TRX"],
      ["another coin", { payCoinCode: "USDT", payCoinAmt: "9" }, "USDT"],
    ])("prices a TRX quote from pledgeTrxNum only: %s", async (_label, fields, payCoinCode) => {
      mockedQueryPreorderInfo.mockResolvedValueOnce({ ...TRX_QUOTE, ...fields } as never);

      await expect(getEnergyRentQuote(mockLogger, trxConfig, trxRequest)).resolves.toMatchObject({
        payCoinCode,
        payCoinAmt: "1.535",
      });
    });

    it("never prices a USDT quote from pledgeTrxNum", async () => {
      mockedQueryPreorderInfo.mockResolvedValueOnce(TRX_QUOTE);

      const quote = await getEnergyRentQuote(mockLogger, config, request);

      expect(quote.payCoinCode).toBeUndefined();
      expect(quote.payCoinAmt).toBeUndefined();
    });

    it("refuses a TRX quote while the TRX switch is off, without calling Tronify", async () => {
      await expect(getEnergyRentQuote(mockLogger, config, trxRequest)).rejects.toBeInstanceOf(
        EnergyRentProviderNotConfigured,
      );
      expect(mockedQueryPreorderInfo).not.toHaveBeenCalled();
    });
  });

  describe("craftEnergyRentTransaction", () => {
    it("returns the order id, unsigned transaction, payment amount and payment expiry", async () => {
      const transaction = {
        visible: false,
        txID: SIGNABLE_TX_ID,
        raw_data: {},
        raw_data_hex: SIGNABLE_RAW_DATA_HEX,
      };
      mockedAddTronRentRecord.mockResolvedValueOnce({
        orderId: "order-1",
        transaction,
        payCoinCode: "USDT",
        payCoinAmt: "3.12",
        purchaseEnergyFee: "3",
        purchaseTRXFee: "0",
        purchaseBandwidthFee: "0",
        activeAccountFee: "0",
      });
      const expiration = Date.now() + 5 * 60_000;
      mockedDecodeTransaction.mockResolvedValueOnce(
        decodedTrc20Payment({ data: transferData(3_120_000), expiration }),
      );

      const order = await craftEnergyRentTransaction(mockLogger, config, {
        ...request,
        extraTrx: 0.8,
      });

      expect(mockedAddTronRentRecord.mock.calls[0][2]).toStrictEqual({
        fromAddress: request.payerAddress,
        pledgeAddress: request.receiverAddress,
        pledgeNum: 32000,
        extraTrxNum: "0.8",
        pledgeDay: "0",
        pledgeHour: "0",
        pledgeMinute: "10",
      });
      expect(order).toEqual({
        orderId: "order-1",
        transaction,
        payCoinCode: "USDT",
        payCoinAmt: "3.12",
        paymentExpiresAt: expiration,
      });
    });

    const orderCosting = (payCoinAmt: string, payCoinCode = "USDT") => ({
      orderId: "order-1",
      transaction: {
        visible: false,
        txID: SIGNABLE_TX_ID,
        raw_data: {},
        raw_data_hex: SIGNABLE_RAW_DATA_HEX,
      },
      payCoinCode,
      payCoinAmt,
      purchaseEnergyFee: "3",
      purchaseTRXFee: "0",
      purchaseBandwidthFee: "0",
      activeAccountFee: "0",
    });

    it("accepts an order at or under the approved ceiling", async () => {
      mockedAddTronRentRecord.mockResolvedValueOnce(orderCosting("4.50"));
      mockedDecodeTransaction.mockResolvedValueOnce(
        decodedTrc20Payment({ data: transferData(4_500_000) }),
      );

      const order = await craftEnergyRentTransaction(mockLogger, config, {
        ...request,
        maxPayCoinAmt: "4.5",
      });

      expect(order.payCoinAmt).toBe("4.50");
    });

    it("rejects an order priced above the Review fee plus its margin, naming its price", async () => {
      // 3.36 = 3.2 USDT on Review + 5%.
      mockedAddTronRentRecord.mockResolvedValueOnce(orderCosting("3.5"));

      await expect(
        craftEnergyRentTransaction(mockLogger, config, { ...request, maxPayCoinAmt: "3.36" }),
      ).rejects.toMatchObject({
        name: "TronifyApiError",
        rule: "ceiling",
        payCoinAmt: "3.5",
        payCoinCode: "USDT",
      });
    });

    it.each(["payCoinCode", "payCoinAmt"])(
      "refuses a USDT order that came back without %s, keeping its id",
      async field => {
        mockedAddTronRentRecord.mockResolvedValueOnce({
          ...orderCosting("1.0"),
          [field]: undefined,
        });

        await expect(craftEnergyRentTransaction(mockLogger, config, request)).rejects.toMatchObject(
          { rule: "payCoin", orderId: "order-1" },
        );
      },
    );

    it("refuses to order while the TRX switch is off", async () => {
      await expect(
        craftEnergyRentTransaction(mockLogger, config, trxRequest),
      ).rejects.toBeInstanceOf(EnergyRentProviderNotConfigured);
      expect(mockedAddTronRentRecord).not.toHaveBeenCalled();
    });

    describe("paid in TRX", () => {
      const realUtils = jest.requireActual<typeof import("../utils")>("../utils");
      const TRX_EXPIRATION = Number(
        realUtils.decodeRawData(TRX_ORDER.transaction.raw_data_hex).expiration,
      );
      const A_MINUTE_BEFORE_EXPIRATION = TRX_EXPIRATION - 60_000;
      const TRX_TRANSFER_BYTES_BEFORE_AMOUNT =
        "0a1541484d54851263295961c3650e11e55f009425a4e712154129228e5d382b7a2c2a0dbc05e6d6507f4dbb3bbe";
      let now: jest.SpyInstance<number, []>;

      beforeEach(() => {
        mockedDecodeTransaction.mockImplementation(realUtils.decodeTransaction);
        mockedFetchTronAccount.mockReset();
        mockedFetchTronAccount.mockImplementation(async (_logger, _config, address) => [
          { address: decode58Check(address).toLowerCase(), trc20: [] },
        ]);
        now = jest.spyOn(Date, "now").mockReturnValue(A_MINUTE_BEFORE_EXPIRATION);
      });
      afterEach(() => {
        now.mockRestore();
      });

      type PaymentParts = { proto: any; raw: any; contract: any; transfer: any };
      const editedPayment = (edit: (parts: PaymentParts) => void, transferHex?: string): string => {
        const proto = (globalThis as unknown as { TronWebProto: Record<string, any> }).TronWebProto;
        const raw = proto.Transaction.raw.deserializeBinary(
          Buffer.from(TRX_ORDER.transaction.raw_data_hex, "hex"),
        );
        const contract = raw.getContractList()[0];
        const transfer = proto.TransferContract.deserializeBinary(
          contract.getParameter().getValue_asU8(),
        );
        edit({ proto, raw, contract, transfer });
        contract
          .getParameter()
          .setValue(
            transferHex === undefined
              ? transfer.serializeBinary()
              : Buffer.from(transferHex, "hex"),
          );
        return Buffer.from(raw.serializeBinary()).toString("hex");
      };
      const orderPaying = (rawDataHex: string, fields: Record<string, unknown> = {}) => ({
        ...TRX_ORDER,
        transaction: {
          ...TRX_ORDER.transaction,
          txID: realUtils.tronTxIdFromRawDataHex(rawDataHex),
          raw_data_hex: rawDataHex,
        },
        ...fields,
      });
      const craftTrx = (
        order: Record<string, unknown> = TRX_ORDER,
        overrides: { config?: TronCoinConfig; request?: Record<string, unknown> } = {},
      ) => {
        mockedAddTronRentRecord.mockResolvedValueOnce(order as never);
        return craftEnergyRentTransaction(mockLogger, overrides.config ?? trxConfig, {
          ...trxRequest,
          ...overrides.request,
        });
      };

      it("leaves extraTrxNum out of the order", async () => {
        await craftTrx();

        expect(mockedAddTronRentRecord.mock.calls[0][2]).toStrictEqual(TRX_ORDER_PARAMS);
      });

      it("accepts Tronify's real payment a minute before it expires, expiring when its bytes say", async () => {
        await expect(craftTrx()).resolves.toEqual({
          orderId: TRX_ORDER.orderId,
          transaction: TRX_ORDER.transaction,
          payCoinCode: "TRX",
          payCoinAmt: "1.535",
          paymentExpiresAt: TRX_EXPIRATION,
        });
        expect(mockedFetchTronAccount).toHaveBeenCalledWith(
          mockLogger,
          trxConfig,
          TRONIFY_PAYEES[0],
        );
      });

      it("accepts Tronify's real payment at the time it was built", async () => {
        now.mockReturnValue(
          Number(realUtils.decodeRawData(TRX_ORDER.transaction.raw_data_hex).timestamp),
        );

        await expect(craftTrx()).resolves.toMatchObject({ paymentExpiresAt: TRX_EXPIRATION });
      });

      it("creates a TRX order when asked of the provider directly", async () => {
        mockedAddTronRentRecord.mockResolvedValueOnce(TRX_ORDER);

        await expect(
          getEnergyProvider(trxConfig).createOrder(mockLogger, trxConfig, trxRequest),
        ).resolves.toMatchObject({ orderId: TRX_ORDER.orderId, payCoinAmt: "1.535" });
      });

      it.each<[string, string, () => string]>([
        ["a USDT transfer", "shape", () => TRONIFY_PAYMENTS[1].rawDataHex],
        ["no transfer", "shape", () => editedPayment(({ raw }) => raw.clearContractList())],
        [
          "two transfers",
          "shape",
          () => editedPayment(({ raw, contract }) => raw.addContract(contract.cloneMessage())),
        ],
        [
          "a transfer declared as a contract call",
          "shape",
          () => editedPayment(({ contract }) => contract.setType(31)),
        ],
        [
          "a type URL naming another contract",
          "typeUrl",
          () =>
            editedPayment(({ contract }) =>
              contract
                .getParameter()
                .setTypeUrl("type.googleapis.com/protocol.TriggerSmartContract"),
            ),
        ],
        [
          "an unknown field after the transaction",
          "encoding",
          () => TRX_ORDER.transaction.raw_data_hex + "9a060400000000",
        ],
        [
          "an unknown field in the transfer",
          "encoding",
          () => editedPayment(() => undefined, TRX_TRANSFER_BYTES_BEFORE_AMOUNT + "1898d85d2001"),
        ],
        [
          "an amount of 2^63 - 1, which re-encoding cannot write back",
          "encoding",
          () =>
            editedPayment(
              () => undefined,
              TRX_TRANSFER_BYTES_BEFORE_AMOUNT + "18ffffffffffffffff7f",
            ),
        ],
        ["a memo", "memo", () => editedPayment(({ raw }) => raw.setData(Buffer.from("hi")))],
        ["scripts", "scripts", () => editedPayment(({ raw }) => raw.setScripts(Buffer.from([1])))],
        [
          "authorities",
          "auths",
          () =>
            editedPayment(({ proto, raw }) => {
              const authority = new proto.authority();
              authority.setPermissionName(Buffer.from("active"));
              raw.addAuths(authority);
            }),
        ],
        [
          "a non-owner permission",
          "permission",
          () => editedPayment(({ contract }) => contract.setPermissionId(2)),
        ],
        ["a fee_limit", "feeLimit", () => editedPayment(({ raw }) => raw.setFeeLimit(1))],
        ["a negative fee_limit", "feeLimit", () => editedPayment(({ raw }) => raw.setFeeLimit(-1))],
        [
          "a contract provider",
          "contractFields",
          () => editedPayment(({ contract }) => contract.setProvider(Buffer.from([1]))),
        ],
        [
          "a contract name",
          "contractFields",
          () => editedPayment(({ contract }) => contract.setContractname(Buffer.from("x"))),
        ],
        ["a block number", "reference", () => editedPayment(({ raw }) => raw.setRefBlockNum(1))],
        [
          "a 3-byte block reference",
          "reference",
          () => editedPayment(({ raw }) => raw.setRefBlockBytes(Buffer.from("d82500", "hex"))),
        ],
        [
          "a 7-byte block hash",
          "reference",
          () => editedPayment(({ raw }) => raw.setRefBlockHash(Buffer.alloc(7))),
        ],
        [
          "another owner than the payer",
          "owner",
          () =>
            editedPayment(({ transfer }) =>
              transfer.setOwnerAddress(Buffer.from(decode58Check(request.payerAddress), "hex")),
            ),
        ],
        [
          "a payee Tronify does not list",
          "payee",
          () =>
            editedPayment(({ transfer }) =>
              transfer.setToAddress(Buffer.from(UNLISTED_RECIPIENT_HEX, "hex")),
            ),
        ],
        ["no amount", "amount", () => editedPayment(({ transfer }) => transfer.setAmount(0))],
        [
          "a negative amount",
          "amount",
          () => editedPayment(({ transfer }) => transfer.setAmount(-1)),
        ],
        [
          "one sun more than the order",
          "amount",
          () => editedPayment(({ transfer }) => transfer.setAmount(1_535_001)),
        ],
        [
          "one sun less than the order",
          "amount",
          () => editedPayment(({ transfer }) => transfer.setAmount(1_534_999)),
        ],
        [
          "a timestamp that grows it to 271 bandwidth",
          "bandwidth",
          () => editedPayment(({ raw }) => raw.setTimestamp(-1)),
        ],
        [
          "an expiration past the accepted window",
          "expiration",
          () =>
            editedPayment(({ raw }) =>
              raw.setExpiration(TRX_EXPIRATION + ENERGY_RENT_PAYMENT_MAX_EXPIRY_MS),
            ),
        ],
      ])("refuses a payment carrying %s (rule %s)", async (_label, rule, payment) => {
        await expect(craftTrx(orderPaying(payment()))).rejects.toMatchObject(refusal(rule));
      });

      it("refuses a payment of no TRX, even for an order priced at 0", async () => {
        const payment = editedPayment(({ transfer }) => transfer.setAmount(0));

        await expect(craftTrx(orderPaying(payment, { pledgeTrxNum: "0" }))).rejects.toMatchObject(
          refusal("amount"),
        );
      });

      it("refuses an amount of 2^53 sun, outside the safe integer range, even at its own price", async () => {
        const payment = editedPayment(({ transfer }) => transfer.setAmount(2 ** 53));

        await expect(
          craftTrx(orderPaying(payment, { pledgeTrxNum: "9007199254.740992" }), {
            request: { maxPayCoinAmt: "9007199255" },
          }),
        ).rejects.toMatchObject(refusal("amount"));
      });

      it("accepts a payment of exactly 270 bandwidth", async () => {
        const payment = editedPayment(({ raw }) => raw.setTimestamp(2 ** 62));

        expect(realUtils.signedTxBandwidth(payment)).toBe(270);
        await expect(craftTrx(orderPaying(payment))).resolves.toMatchObject({
          orderId: TRX_ORDER.orderId,
        });
      });

      it("refuses a TRX payment offered for a USDT rent", async () => {
        mockedAddTronRentRecord.mockResolvedValueOnce({
          ...orderCosting("1.535"),
          transaction: TRX_ORDER.transaction,
        });

        await expect(
          craftEnergyRentTransaction(mockLogger, config, {
            ...request,
            payerAddress: trxRequest.payerAddress,
          }),
        ).rejects.toMatchObject(refusal("shape"));
      });

      it.each<[string, string, Record<string, unknown>]>([
        ["a fractional amount", "amount", { amount: 1_535_000.5 }],
        ["a non-numeric amount", "amount", { amount: Number.NaN }],
        ["an amount as text", "amount", { amount: "1535000" }],
      ])("refuses decoded bytes carrying %s (rule %s)", async (_label, rule, value) => {
        const decoded = await realUtils.decodeTransaction(TRX_ORDER.transaction.raw_data_hex);
        const [contract] = decoded.raw_data.contract;
        mockedDecodeTransaction.mockResolvedValueOnce({
          ...decoded,
          raw_data: {
            ...decoded.raw_data,
            contract: [
              {
                ...contract,
                parameter: {
                  ...contract.parameter,
                  value: { ...contract.parameter.value, ...value },
                },
              },
            ],
          },
        });

        await expect(craftTrx()).rejects.toMatchObject(refusal(rule));
      });

      it("accepts a fee_limit decoded as 0", async () => {
        const decoded = await realUtils.decodeTransaction(TRX_ORDER.transaction.raw_data_hex);
        mockedDecodeTransaction.mockResolvedValueOnce({
          ...decoded,
          raw_data: { ...decoded.raw_data, fee_limit: 0 },
        });

        await expect(craftTrx()).resolves.toMatchObject({ orderId: TRX_ORDER.orderId });
      });

      it.each<[string, unknown]>([
        ["a price a fraction of a sun above the payment", "1.5350001"],
        ["a price a fraction of a sun below the payment", "1.5349999"],
        ["a price a fraction of a sun above the approved ceiling", "1.6100001"],
        ["a price as a number", 1.535],
        ["a price as an object that cannot be read as text", { toString: null }],
        ["a price in exponent form", "1.535e0"],
      ])("refuses an order carrying %s, offering no new price", async (_label, pledgeTrxNum) => {
        const error = await craftTrx({ ...TRX_ORDER, pledgeTrxNum }).catch(e => e);

        expect(error).toMatchObject(refusal("ceiling"));
        expect(error.payCoinAmt).toBeUndefined();
        expect(classifyRentOrderError(error)).toBeNull();
      });

      it("refuses a payment above the 30 TRX cap, even within the approved ceiling", async () => {
        const payment = editedPayment(({ transfer }) => transfer.setAmount(30_500_000));

        await expect(
          craftTrx(orderPaying(payment, { pledgeTrxNum: "30.5" }), {
            request: { maxPayCoinAmt: "31" },
          }),
        ).rejects.toMatchObject(refusal("cap"));
      });

      it("applies the TRX cap from coin-config", async () => {
        const capped = tronifyConfig({ trxPaymentEnabled: true, maxRentAmountTrx: 1.5 });

        await expect(craftTrx(TRX_ORDER, { config: capped })).rejects.toMatchObject(refusal("cap"));
      });

      it("accepts a payment of exactly the TRX cap from coin-config", async () => {
        const capped = tronifyConfig({ trxPaymentEnabled: true, maxRentAmountTrx: 1.535 });

        await expect(craftTrx(TRX_ORDER, { config: capped })).resolves.toMatchObject({
          orderId: TRX_ORDER.orderId,
        });
      });

      it.each<[string, unknown[]]>([
        ["no account", []],
        ["another account", [{ address: decode58Check(request.receiverAddress).toLowerCase() }]],
        ["an account without an address", [{}]],
      ])(
        "refuses a payee the chain doesn't show as active when it answers with %s",
        async (_label, accounts) => {
          mockedFetchTronAccount.mockResolvedValueOnce(accounts as never);

          await expect(craftTrx()).rejects.toMatchObject(refusal("payeeInactive"));
        },
      );

      it("refuses the payment when the payee lookup fails, logging no rule", async () => {
        const failure = new Error("socket hang up");
        mockedFetchTronAccount.mockRejectedValueOnce(failure);

        await expect(craftTrx()).rejects.toBe(failure);
        expect(mockLogger).not.toHaveBeenCalledWith(
          "tron/energyRent",
          "rent payment rejected before signing",
          expect.anything(),
        );
      });

      it("does not look the payee up for a payment refused on its bytes", async () => {
        const payment = editedPayment(({ transfer }) => transfer.setAmount(1_535_001));

        await expect(craftTrx(orderPaying(payment))).rejects.toMatchObject(refusal("amount"));
        expect(mockedFetchTronAccount).not.toHaveBeenCalled();
      });

      it.each([
        ["59,999 ms", TRX_EXPIRATION - 59_999],
        ["no time", TRX_EXPIRATION],
      ])("refuses a payment with %s left to sign it", async (_label, at) => {
        now.mockReturnValue(at);

        await expect(craftTrx()).rejects.toMatchObject(refusal("expiration"));
      });

      it("refuses a payment whose signing time runs out during the payee lookup", async () => {
        mockedFetchTronAccount.mockImplementationOnce(async (_logger, _config, address) => {
          now.mockReturnValue(TRX_EXPIRATION - 59_000);
          return [{ address: decode58Check(address).toLowerCase() }] as never;
        });

        await expect(craftTrx()).rejects.toMatchObject(refusal("expiration"));
      });

      it.each(["-1", "not-a-number"])(
        "refuses an order priced at %s TRX, naming no price",
        async price => {
          mockedAddTronRentRecord.mockResolvedValueOnce({ ...TRX_ORDER, pledgeTrxNum: price });

          const error = await craftEnergyRentTransaction(mockLogger, trxConfig, trxRequest).catch(
            e => e,
          );

          expect(error).toMatchObject({ name: "TronifyApiError", rule: "ceiling" });
          expect(error.payCoinAmt).toBeUndefined();
        },
      );

      it("refuses an order priced at 0 TRX", async () => {
        mockedAddTronRentRecord.mockResolvedValueOnce({ ...TRX_ORDER, pledgeTrxNum: "0" });

        await expect(
          craftEnergyRentTransaction(mockLogger, trxConfig, trxRequest),
        ).rejects.toBeInstanceOf(TronifyApiError);
      });

      it("names the new price in TRX when the order costs more than approved, up to the TRX cap", async () => {
        mockedAddTronRentRecord.mockResolvedValueOnce({ ...TRX_ORDER, pledgeTrxNum: "30" });

        const error = await craftEnergyRentTransaction(mockLogger, trxConfig, trxRequest).catch(
          e => e,
        );

        expect(error).toMatchObject({ rule: "ceiling", payCoinAmt: "30", payCoinCode: "TRX" });
        expect(classifyRentOrderError(error)).toMatchObject({
          reason: "priceAboveApproved",
          offered: { asset: { type: "native" }, amount: 30_000_000n },
        });
      });

      it("names no price for an order above the TRX cap", async () => {
        mockedAddTronRentRecord.mockResolvedValueOnce({ ...TRX_ORDER, pledgeTrxNum: "30.1" });

        const error = await craftEnergyRentTransaction(mockLogger, trxConfig, trxRequest).catch(
          e => e,
        );

        expect(error.rule).toBe("ceiling");
        expect(error.payCoinAmt).toBeUndefined();
        expect(error.payCoinCode).toBeUndefined();
        expect(classifyRentOrderError(error)).toBeNull();
      });

      it("refuses an order that came back without a TRX price, keeping its id", async () => {
        mockedAddTronRentRecord.mockResolvedValueOnce({ ...TRX_ORDER, pledgeTrxNum: undefined });

        await expect(
          craftEnergyRentTransaction(mockLogger, trxConfig, trxRequest),
        ).rejects.toMatchObject({ rule: "payCoin", orderId: TRX_ORDER.orderId });
      });
    });

    it.each([
      ["a USDT payment approved in TRX", { ...request, maxPayCoinCode: "TRX" }],
      ["a TRX payment approved in USDT", { ...trxRequest, maxPayCoinCode: "USDT" }],
    ])("rejects %s before ordering", async (_label, mismatched) => {
      await expect(
        craftEnergyRentTransaction(mockLogger, trxConfig, mismatched),
      ).rejects.toMatchObject({ name: "TronifyApiError", rule: "payCoin" });
      expect(mockedAddTronRentRecord).not.toHaveBeenCalled();
    });

    it("rejects an order priced above the cap without naming its price", async () => {
      mockedAddTronRentRecord.mockResolvedValueOnce(orderCosting("10.5"));

      const error = await craftEnergyRentTransaction(mockLogger, config, {
        ...request,
        maxPayCoinAmt: "3.36",
      }).catch(e => e);

      expect(error).toMatchObject({ name: "TronifyApiError", rule: "ceiling" });
      expect(error.payCoinAmt).toBeUndefined();
    });

    it("rejects an order priced in a different coin than was approved", async () => {
      mockedAddTronRentRecord.mockResolvedValueOnce(orderCosting("1.0", "TRX"));

      await expect(craftEnergyRentTransaction(mockLogger, config, request)).rejects.toMatchObject({
        name: "TronifyApiError",
        rule: "payCoin",
      });
    });

    it("rejects an order whose coin code is not a string, before reading its payment", async () => {
      mockedAddTronRentRecord.mockResolvedValueOnce({
        ...orderCosting("1.0"),
        payCoinCode: ["USDT"],
      } as never);

      await expect(craftEnergyRentTransaction(mockLogger, config, request)).rejects.toMatchObject({
        name: "TronifyApiError",
        rule: "payCoin",
      });
      expect(mockedDecodeTransaction).not.toHaveBeenCalled();
    });

    it("rejects an order whose amount cannot be parsed, naming no price", async () => {
      mockedAddTronRentRecord.mockResolvedValueOnce(orderCosting("not-a-number"));

      const error = await craftEnergyRentTransaction(mockLogger, config, request).catch(e => e);

      expect(error).toMatchObject({ name: "TronifyApiError", rule: "ceiling" });
      expect(error.payCoinAmt).toBeUndefined();
    });

    it.each([
      ["no ceiling", { maxPayCoinAmt: undefined }],
      ["a ceiling without a coin code", { maxPayCoinCode: undefined }],
      ["an unparseable ceiling", { maxPayCoinAmt: "not-a-number" }],
    ])("rejects a request carrying %s before ordering", async (_label, ceiling) => {
      await expect(
        craftEnergyRentTransaction(mockLogger, config, { ...request, ...ceiling }),
      ).rejects.toMatchObject({ name: "TronifyApiError", rule: "ceiling" });
      expect(mockedAddTronRentRecord).not.toHaveBeenCalled();
    });

    it.each([
      ["missing", undefined],
      ["empty", []],
      ["holding an invalid address", [...TRONIFY_PAYEES, "not-an-address"]],
      ["holding a non-TRON address", [...TRONIFY_PAYEES, "1A1zP1eP5QGefi2DMPTfTL5SLmv7DivfNa"]],
    ])("refuses to order while the payment addresses are %s", async (_label, paymentAddresses) => {
      await expect(
        craftEnergyRentTransaction(mockLogger, tronifyConfig({ paymentAddresses }), request),
      ).rejects.toBeInstanceOf(EnergyRentProviderNotConfigured);
      expect(mockedAddTronRentRecord).not.toHaveBeenCalled();
    });

    it.each([
      ["a missing transaction", { ...orderCosting("1.0"), transaction: {} }],
      [
        "a non-hex raw_data_hex",
        {
          ...orderCosting("1.0"),
          transaction: { txID: "abc", raw_data: {}, raw_data_hex: "nothex" },
        },
      ],
      [
        "an empty txID",
        { ...orderCosting("1.0"), transaction: { txID: "", raw_data: {}, raw_data_hex: "abcd" } },
      ],
      [
        "a txID that does not match raw_data_hex",
        {
          ...orderCosting("1.0"),
          transaction: { txID: "abc", raw_data: {}, raw_data_hex: SIGNABLE_RAW_DATA_HEX },
        },
      ],
      [
        "a missing raw_data",
        {
          ...orderCosting("1.0"),
          transaction: { txID: SIGNABLE_TX_ID, raw_data_hex: SIGNABLE_RAW_DATA_HEX },
        },
      ],
      ["an empty orderId", { ...orderCosting("1.0"), orderId: "" }],
      ["no orderId", { ...orderCosting("1.0"), orderId: undefined }],
    ])("rejects an order with %s (no signable payment)", async (_label, malformed) => {
      mockedAddTronRentRecord.mockResolvedValueOnce(malformed as never);

      await expect(craftEnergyRentTransaction(mockLogger, config, request)).rejects.toMatchObject({
        name: "TronifyApiError",
        rule: "signableOrder",
      });
    });

    describe("signed-bytes verification", () => {
      const approvedUsdt = { ...request, maxPayCoinAmt: "4.5" };

      it.each([
        ["the TRON (41) address-word form", TRON_ADDRESS_WORD],
        ["the EVM (00) address-word form", EVM_ADDRESS_WORD],
      ])(
        "accepts a USDT transfer from the payer within the approved amount, in %s",
        async (_label, addressWord) => {
          mockedAddTronRentRecord.mockResolvedValueOnce(orderCosting("4.50"));
          mockedDecodeTransaction.mockResolvedValueOnce(
            decodedTrc20Payment({ data: transferData(4_500_000, addressWord) }),
          );

          await expect(
            craftEnergyRentTransaction(mockLogger, config, approvedUsdt),
          ).resolves.toMatchObject({ orderId: "order-1" });
        },
      );

      it("accepts the 100 TRX fee_limit Tronify builds its payments with", async () => {
        mockedAddTronRentRecord.mockResolvedValueOnce(orderCosting("1.0"));
        mockedDecodeTransaction.mockResolvedValueOnce(
          decodedTrc20Payment({ fee_limit: 100_000_000 }),
        );

        await expect(
          craftEnergyRentTransaction(mockLogger, config, request),
        ).resolves.toMatchObject({
          orderId: "order-1",
        });
      });

      it("accepts an expiration a few minutes out, inside the accepted window", async () => {
        mockedAddTronRentRecord.mockResolvedValueOnce(orderCosting("1.0"));
        mockedDecodeTransaction.mockResolvedValueOnce(
          decodedTrc20Payment({ expiration: Date.now() + 6 * 60_000 }),
        );

        await expect(
          craftEnergyRentTransaction(mockLogger, config, request),
        ).resolves.toMatchObject({ orderId: "order-1" });
      });

      it.each([
        ["the next whole base unit", 3_124_528],
        ["the whole base unit below", 3_124_527],
      ])("accepts a sub-unit quote paid as %s", async (_label, paid) => {
        mockedAddTronRentRecord.mockResolvedValueOnce(orderCosting("3.1245271"));
        mockedDecodeTransaction.mockResolvedValueOnce(
          decodedTrc20Payment({ data: transferData(paid) }),
        );

        await expect(
          craftEnergyRentTransaction(mockLogger, config, request),
        ).resolves.toMatchObject({
          orderId: "order-1",
        });
      });

      it("rejects a sub-unit quote paid two base units short", async () => {
        mockedAddTronRentRecord.mockResolvedValueOnce(orderCosting("3.1245271"));
        mockedDecodeTransaction.mockResolvedValueOnce(
          decodedTrc20Payment({ data: transferData(3_124_526) }),
        );

        await expect(craftEnergyRentTransaction(mockLogger, config, request)).rejects.toMatchObject(
          { name: "TronifyApiError", rule: "amount" },
        );
      });

      it("rejects an order that charges nothing, even when the payment matches it", async () => {
        mockedAddTronRentRecord.mockResolvedValueOnce(orderCosting("0"));
        mockedDecodeTransaction.mockResolvedValueOnce(
          decodedTrc20Payment({ data: transferData(0) }),
        );

        await expect(craftEnergyRentTransaction(mockLogger, config, request)).rejects.toMatchObject(
          { name: "TronifyApiError", rule: "amount" },
        );
      });

      // Each payment's own expiration is long past: judge it from a minute before then.
      const craftReal = async (
        rawDataHex: string,
        txID: string,
        payCoinAmt: string,
        payerAddress: string,
      ) => {
        const realUtils = jest.requireActual<typeof import("../utils")>("../utils");
        const { raw_data } = await realUtils.decodeTransaction(rawDataHex);
        const now = jest.spyOn(Date, "now").mockReturnValue(Number(raw_data.expiration) - 60_000);
        mockedAddTronRentRecord.mockResolvedValueOnce({
          ...orderCosting(payCoinAmt),
          transaction: { visible: false, txID, raw_data: {}, raw_data_hex: rawDataHex },
        });
        mockedDecodeTransaction.mockImplementationOnce(realUtils.decodeTransaction);
        mockedIsCanonical.mockImplementationOnce(realUtils.isCanonicalTriggerSmartContractTx);
        try {
          return await craftEnergyRentTransaction(mockLogger, config, {
            ...request,
            payerAddress,
            maxPayCoinAmt: "3.37",
          });
        } finally {
          now.mockRestore();
        }
      };

      it.each(
        TRONIFY_PAYMENTS.map(
          payment => [payment.payee, payment.txId.slice(0, 8), payment] as const,
        ),
      )(
        "accepts a real Tronify payment to %s (tx %s), expiring when its bytes say",
        async (_payee, _txId, { rawDataHex, txId, payCoinAmt, payer }) => {
          const realUtils = jest.requireActual<typeof import("../utils")>("../utils");
          const { raw_data } = await realUtils.decodeTransaction(rawDataHex);

          await expect(craftReal(rawDataHex, txId, payCoinAmt, payer)).resolves.toMatchObject({
            orderId: "order-1",
            paymentExpiresAt: Number(raw_data.expiration),
          });
        },
      );

      it("rejects a real protobuf-encoded payment to an address Tronify does not list", async () => {
        await expect(
          craftReal(USDT_PAYMENT_RAW_DATA_HEX, USDT_PAYMENT_TX_ID, "3.2", request.payerAddress),
        ).rejects.toMatchObject({ name: "TronifyApiError", rule: "payee" });
      });

      it.each([
        ["bytes the decoder does not read", JUNE_PAYMENT_PADDED, "encoding"],
        ["a memo", JUNE_PAYMENT_WITH_MEMO, "memo"],
      ])("rejects a real payment carrying %s", async (_label, { rawDataHex, txId }, rule) => {
        const { payer, payCoinAmt } = TRONIFY_PAYMENTS[0];

        await expect(craftReal(rawDataHex, txId, payCoinAmt, payer)).rejects.toMatchObject({
          name: "TronifyApiError",
          rule,
        });
      });

      it("accepts an unset memo and the owner permission", async () => {
        mockedAddTronRentRecord.mockResolvedValueOnce(orderCosting("1.0"));
        mockedDecodeTransaction.mockResolvedValueOnce(
          decodedTrc20Payment({ raw: { data: "", scripts: "", auths: [] }, Permission_id: 0 }),
        );

        await expect(
          craftEnergyRentTransaction(mockLogger, config, request),
        ).resolves.toMatchObject({ orderId: "order-1" });
      });

      it("rejects a payment above the 10 USDT cap, even within an approved ceiling", async () => {
        mockedAddTronRentRecord.mockResolvedValueOnce(orderCosting("10.5"));
        mockedDecodeTransaction.mockResolvedValueOnce(
          decodedTrc20Payment({ data: transferData(10_500_000) }),
        );

        await expect(
          craftEnergyRentTransaction(mockLogger, config, { ...request, maxPayCoinAmt: "11" }),
        ).rejects.toMatchObject({ name: "TronifyApiError", rule: "cap" });
      });

      it("accepts a payment of exactly the 10 USDT cap", async () => {
        mockedAddTronRentRecord.mockResolvedValueOnce(orderCosting("10"));
        mockedDecodeTransaction.mockResolvedValueOnce(
          decodedTrc20Payment({ data: transferData(10_000_000) }),
        );

        await expect(
          craftEnergyRentTransaction(mockLogger, config, { ...request, maxPayCoinAmt: "10" }),
        ).resolves.toMatchObject({ orderId: "order-1" });
      });

      it("applies the cap from coin-config", async () => {
        mockedAddTronRentRecord.mockResolvedValueOnce(orderCosting("1.0"));
        mockedDecodeTransaction.mockResolvedValueOnce(decodedTrc20Payment());

        await expect(
          craftEnergyRentTransaction(mockLogger, tronifyConfig({ maxRentAmount: 0.5 }), request),
        ).rejects.toMatchObject({ name: "TronifyApiError", rule: "cap" });
      });

      it("logs the failed rule and order id, and no address", async () => {
        mockedAddTronRentRecord.mockResolvedValueOnce(orderCosting("1.0"));
        mockedDecodeTransaction.mockResolvedValueOnce(
          decodedTrc20Payment({
            data: transferData(ONE_USDT, "0".repeat(22) + UNLISTED_RECIPIENT_HEX),
          }),
        );

        await expect(craftEnergyRentTransaction(mockLogger, config, request)).rejects.toThrow(
          "Energy-rent payment goes to an address Tronify does not list",
        );
        expect(mockLogger).toHaveBeenCalledWith(
          "tron/energyRent",
          "rent payment rejected before signing",
          { rule: "payee", orderId: "order-1" },
        );
      });

      it("logs an unsignable order with the order id Tronify returned", async () => {
        mockedAddTronRentRecord.mockResolvedValueOnce({
          ...orderCosting("1.0"),
          transaction: { txID: "abc", raw_data: {}, raw_data_hex: SIGNABLE_RAW_DATA_HEX },
        } as never);

        await expect(craftEnergyRentTransaction(mockLogger, config, request)).rejects.toThrow(
          "Tronify returned an energy-rent order missing a signable transaction",
        );
        expect(mockLogger).toHaveBeenCalledWith(
          "tron/energyRent",
          "rent payment rejected before signing",
          { rule: "signableOrder", orderId: "order-1" },
        );
      });

      it.each([
        ["an error code", new TronifyApiError("Parameter error", { resCode: 114 })],
        ["a network error", new Error("socket hang up")],
      ])(
        "does not log a Tronify call failing with %s as a rejected payment",
        async (_label, error) => {
          mockedAddTronRentRecord.mockRejectedValueOnce(error);

          await expect(craftEnergyRentTransaction(mockLogger, config, request)).rejects.toThrow(
            error.message,
          );
          expect(mockLogger).not.toHaveBeenCalled();
        },
      );

      it("rejects decoded bytes carrying no contract list", async () => {
        mockedAddTronRentRecord.mockResolvedValueOnce(orderCosting("1.0"));
        mockedDecodeTransaction.mockResolvedValueOnce({
          txID: "abc",
          raw_data_hex: SIGNABLE_RAW_DATA_HEX,
          raw_data: { expiration: Date.now() + 60_000 },
        });

        await expect(craftEnergyRentTransaction(mockLogger, config, request)).rejects.toMatchObject(
          { name: "TronifyApiError", rule: "shape" },
        );
      });

      it.each([
        [
          "a native TRX TransferContract",
          "shape",
          decodedTrc20Payment({ type: "TransferContract" }),
        ],
        ["two contracts", "shape", decodedTrc20Payment({ contracts: 2 })],
        [
          "a different owner than the payer",
          "owner",
          decodedTrc20Payment({ owner_address: decode58Check(request.receiverAddress) }),
        ],
        [
          "a contract other than USDT",
          "contract",
          decodedTrc20Payment({
            contract_address: decode58Check("TEkxiTehnzSmSe2XqrBj4w32RUN966rdz8"),
          }),
        ],
        ["a TRX call_value", "callValue", decodedTrc20Payment({ call_value: 1 })],
        ["a TRC-10 call_token_value", "callValue", decodedTrc20Payment({ call_token_value: 1 })],
        ["a TRC-10 token_id", "callValue", decodedTrc20Payment({ token_id: 1_002_000 })],
        [
          "an approve() selector",
          "transferCall",
          decodedTrc20Payment({ data: "095ea7b3" + transferData(ONE_USDT).slice(8) }),
        ],
        [
          "trailing bytes after the amount word",
          "transferCall",
          decodedTrc20Payment({ data: transferData(ONE_USDT) + "00" }),
        ],
        [
          "non-zero address padding",
          "transferCall",
          decodedTrc20Payment({
            data: "a9059cbb" + "01" + TRON_ADDRESS_WORD.slice(2) + transferData(ONE_USDT).slice(72),
          }),
        ],
        [
          "an address word prefixed 42",
          "transferCall",
          decodedTrc20Payment({
            data:
              "a9059cbb" +
              "0".repeat(22) +
              "42" +
              RECIPIENT_HEX.slice(2) +
              transferData(ONE_USDT).slice(72),
          }),
        ],
        ["no call data", "transferCall", decodedTrc20Payment({ data: "" })],
        [
          "a fee_limit above the 100 TRX bound",
          "feeLimit",
          decodedTrc20Payment({ fee_limit: 100_000_001 }),
        ],
        [
          "an amount above the approved order",
          "amount",
          decodedTrc20Payment({ data: transferData(ONE_USDT + 1) }),
        ],
        [
          "an amount below the approved order",
          "amount",
          decodedTrc20Payment({ data: transferData(ONE_USDT - 1) }),
        ],
        ["a zero amount", "amount", decodedTrc20Payment({ data: transferData(0) })],
        [
          "an expiration a day out, long enough to be held past a retry",
          "expiration",
          decodedTrc20Payment({ expiration: Date.now() + 24 * 60 * 60_000 }),
        ],
        ["no expiration", "expiration", decodedTrc20Payment({ expiration: null })],
        [
          "an expiration already past",
          "expiration",
          decodedTrc20Payment({ expiration: Date.now() - 1_000 }),
        ],
        ["a non-finite expiration", "expiration", decodedTrc20Payment({ expiration: Number.NaN })],
      ])("rejects signed bytes carrying %s (rule %s)", async (_label, rule, decoded) => {
        mockedAddTronRentRecord.mockResolvedValueOnce(orderCosting("1.0"));
        mockedDecodeTransaction.mockResolvedValueOnce(decoded);

        await expect(craftEnergyRentTransaction(mockLogger, config, request)).rejects.toMatchObject(
          { name: "TronifyApiError", rule },
        );
      });

      it.each([
        [
          "a recipient Tronify does not list",
          "payee",
          decodedTrc20Payment({
            data: transferData(ONE_USDT, "0".repeat(22) + UNLISTED_RECIPIENT_HEX),
          }),
        ],
        ["a memo", "memo", decodedTrc20Payment({ raw: { data: new Uint8Array([0x68, 0x69]) } })],
        ["scripts", "scripts", decodedTrc20Payment({ raw: { scripts: new Uint8Array([0x01]) } })],
        [
          "authorities",
          "auths",
          decodedTrc20Payment({ raw: { auths: [{ permissionName: "active" }] } }),
        ],
        ["a non-owner permission", "permission", decodedTrc20Payment({ Permission_id: 2 })],
      ])("rejects signed bytes carrying %s (rule %s)", async (_label, rule, decoded) => {
        mockedAddTronRentRecord.mockResolvedValueOnce(orderCosting("1.0"));
        mockedDecodeTransaction.mockResolvedValueOnce(decoded);

        await expect(craftEnergyRentTransaction(mockLogger, config, request)).rejects.toMatchObject(
          { name: "TronifyApiError", rule },
        );
      });

      it("rejects when the payment transaction cannot be decoded, keeping the decoder's error", async () => {
        const decodeError = new Error("bad protobuf");
        mockedAddTronRentRecord.mockResolvedValueOnce(orderCosting("1.0"));
        mockedDecodeTransaction.mockRejectedValueOnce(decodeError);

        await expect(craftEnergyRentTransaction(mockLogger, config, request)).rejects.toMatchObject(
          { name: "TronifyApiError", rule: "decode", cause: decodeError },
        );
      });
    });
  });

  describe("broadcastEnergyRentTransaction", () => {
    it("submits the signed payment via uploadHash using its txID as fromHash", async () => {
      mockedUploadHash.mockResolvedValueOnce({});
      const signedTransaction = {
        visible: false,
        txID: "abc",
        raw_data: {},
        raw_data_hex: "0x",
        signature: ["sig"],
      };

      await broadcastEnergyRentTransaction(mockLogger, config, {
        orderId: "order-1",
        signedTransaction,
      });

      expect(mockedUploadHash).toHaveBeenCalledWith(mockLogger, config, {
        orderId: "order-1",
        fromHash: "abc",
        signedData: signedTransaction,
      });
    });
  });

  describe("checkEnergyRentEligibility", () => {
    it.each(["allowed", "blocked"] as const)("passes Tronify's %s answer through", async answer => {
      mockedCheckEligibility.mockResolvedValueOnce(answer);

      await expect(checkEnergyRentEligibility(mockLogger, config)).resolves.toBe(answer);
      expect(mockedCheckEligibility).toHaveBeenCalledWith(mockLogger, config);
    });

    it("rejects when the check fails", async () => {
      mockedCheckEligibility.mockRejectedValueOnce(new TronifyApiError("down", { resCode: 500 }));

      await expect(checkEnergyRentEligibility(mockLogger, config)).rejects.toBeInstanceOf(
        TronifyApiError,
      );
    });

    it("rejects when no provider is configured, without calling Tronify", async () => {
      config = {
        status: { type: "active" },
        explorer: { url: "https://tron.coin.ledger.com" },
      } as unknown as TronCoinConfig;

      await expect(checkEnergyRentEligibility(mockLogger, config)).rejects.toBeInstanceOf(
        EnergyRentProviderNotConfigured,
      );
      expect(mockedCheckEligibility).not.toHaveBeenCalled();
    });
  });

  describe("getEnergyRentStatus", () => {
    const respondWith = (orders: unknown[]) =>
      mockedMyPayOrder.mockResolvedValueOnce({
        data: orders,
        pagination: { page: 1, pageSize: 50, total: orders.length },
      } as never);

    const statusOf = (orderStatus: string) => {
      respondWith([purchaseOrder({ orderStatus })]);
      return getEnergyRentStatus(mockLogger, config, {
        orderId: "order-1",
        payerAddress: request.payerAddress,
      });
    };

    it("looks the order up by the payer address, requesting every order", async () => {
      respondWith([]);

      await getEnergyRentStatus(mockLogger, config, {
        orderId: "order-1",
        payerAddress: request.payerAddress,
      });

      expect(mockedMyPayOrder).toHaveBeenCalledWith(mockLogger, config, {
        fromAddress: request.payerAddress,
        orderType: "2",
        page: 1,
        pageSize: 50,
      });
    });

    it.each([
      ["wait_deposit_send", "pending"],
      ["wait_sale", "paid"],
      ["complete", "delivered"],
      ["timeout", "failed"],
    ])("maps Tronify orderStatus %s to %s", async (orderStatus, expected) => {
      expect(await statusOf(orderStatus)).toBe(expected);
    });

    it("returns 'unknown' when the order is not in the payer's records", async () => {
      respondWith([purchaseOrder({ orderId: "another-order" })]);

      const status = await getEnergyRentStatus(mockLogger, config, {
        orderId: "order-1",
        payerAddress: request.payerAddress,
      });

      expect(status).toBe("unknown");
    });

    it("returns 'unknown' for an unrecognised orderStatus", async () => {
      expect(await statusOf("some_new_status")).toBe("unknown");
    });
  });
});

describe("awaitEnergyDeliveryWith", () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  test("resolves once status becomes delivered", async () => {
    const statuses = ["pending", "paid", "delivered"] as const;
    let i = 0;
    const p = awaitEnergyDeliveryWith(() => Promise.resolve(statuses[i++]), {
      intervalMs: 10,
      timeoutMs: 1000,
    });
    await jest.advanceTimersByTimeAsync(30);
    await expect(p).resolves.toBeUndefined();
  });

  test("throws EnergyDelegationTimeoutError past the deadline", async () => {
    const p = awaitEnergyDeliveryWith(() => Promise.resolve("pending"), {
      intervalMs: 10,
      timeoutMs: 50,
      paymentTxId: "tx",
    });
    const assertion = expect(p).rejects.toBeInstanceOf(EnergyDelegationTimeoutError);
    await jest.advanceTimersByTimeAsync(80);
    await assertion;
  });

  test("throws TronifyApiError when the order fails", async () => {
    const p = awaitEnergyDeliveryWith(() => Promise.resolve("failed"), {
      intervalMs: 10,
      timeoutMs: 1000,
    });
    await expect(p).rejects.toBeInstanceOf(TronifyApiError);
  });

  test("rides out transient status failures and still resolves on delivery", async () => {
    const outcomes: Array<() => Promise<EnergyRentStatus>> = [
      () => Promise.reject(new Error("503 Service Unavailable")),
      () => Promise.reject(new Error("503 Service Unavailable")),
      () => Promise.resolve("delivered"),
    ];
    let i = 0;
    const p = awaitEnergyDeliveryWith(() => outcomes[i++](), {
      intervalMs: 10,
      timeoutMs: 1000,
    });
    await jest.advanceTimersByTimeAsync(30);
    await expect(p).resolves.toBeUndefined();
  });

  test("tolerates exactly maxConsecutiveErrors failures in a row", async () => {
    const outcomes: Array<() => Promise<EnergyRentStatus>> = [
      () => Promise.reject(new Error("503 Service Unavailable")),
      () => Promise.reject(new Error("503 Service Unavailable")),
      () => Promise.resolve("delivered"),
    ];
    let i = 0;
    const p = awaitEnergyDeliveryWith(() => outcomes[i++](), {
      intervalMs: 10,
      timeoutMs: 1000,
      maxConsecutiveErrors: 2,
    });
    await jest.advanceTimersByTimeAsync(30);
    await expect(p).resolves.toBeUndefined();
  });

  test("read exhaustion surfaces a timeout (not DELIVERY_FAILED, which would double-charge a retry), cause preserved", async () => {
    const cause = new Error("503 Service Unavailable");
    const p = awaitEnergyDeliveryWith(() => Promise.reject(cause), {
      intervalMs: 10,
      timeoutMs: 1000,
      paymentTxId: "tx-A-exhausted",
      maxConsecutiveErrors: 3,
    });
    const assertion = expect(p).rejects.toMatchObject({
      name: "EnergyDelegationTimeoutError",
      paymentTxId: "tx-A-exhausted",
      cause,
    });
    await jest.advanceTimersByTimeAsync(60);
    await assertion;
  });

  test("a pre-aborted signal stops the poll before any status read", async () => {
    const controller = new AbortController();
    controller.abort();
    const getStatus = jest.fn<Promise<EnergyRentStatus>, []>().mockResolvedValue("pending");
    const p = awaitEnergyDeliveryWith(getStatus, {
      intervalMs: 10,
      timeoutMs: 1000,
      signal: controller.signal,
    });
    await expect(p).rejects.toBeInstanceOf(EnergyDeliveryAbortedError);
    expect(getStatus).not.toHaveBeenCalled();
  });

  test("aborting mid-poll stops further status reads", async () => {
    const controller = new AbortController();
    const getStatus = jest.fn<Promise<EnergyRentStatus>, []>().mockResolvedValue("pending");
    const p = awaitEnergyDeliveryWith(getStatus, {
      intervalMs: 10,
      timeoutMs: 10_000,
      signal: controller.signal,
    });
    const assertion = expect(p).rejects.toBeInstanceOf(EnergyDeliveryAbortedError);
    await jest.advanceTimersByTimeAsync(25);
    const callsBeforeAbort = getStatus.mock.calls.length;
    controller.abort();
    await jest.advanceTimersByTimeAsync(50);
    await assertion;
    expect(getStatus.mock.calls.length).toBeLessThanOrEqual(callsBeforeAbort + 1);
  });

  test("should poll at the default interval and time out at the default deadline when given no options", async () => {
    const getStatus = jest.fn<Promise<EnergyRentStatus>, []>().mockResolvedValue("pending");
    const p = awaitEnergyDeliveryWith(getStatus);
    const assertion = expect(p).rejects.toBeInstanceOf(EnergyDelegationTimeoutError);

    await jest.advanceTimersByTimeAsync(ENERGY_RENT_POLL_INTERVAL_MS - 1);
    expect(getStatus).toHaveBeenCalledTimes(1);
    await jest.advanceTimersByTimeAsync(1);
    expect(getStatus).toHaveBeenCalledTimes(2);

    await jest.advanceTimersByTimeAsync(ENERGY_RENT_POLL_TIMEOUT_MS);
    await assertion;
  });

  test("times out while a status request is still in flight", async () => {
    const p = awaitEnergyDeliveryWith(() => new Promise<EnergyRentStatus>(() => {}), {
      intervalMs: 10,
      timeoutMs: 50,
      paymentTxId: "tx",
    });
    const assertion = expect(p).rejects.toBeInstanceOf(EnergyDelegationTimeoutError);
    await jest.advanceTimersByTimeAsync(80);
    await assertion;
  });
});

describe("awaitEnergyDelivery (on-chain gate)", () => {
  type NetInfo = Awaited<ReturnType<typeof getTronAccountNetwork>>;
  const netInfo = (energyLimit: number, energyUsed = 0): NetInfo =>
    ({
      family: "tron",
      freeNetUsed: new BigNumber(0),
      freeNetLimit: new BigNumber(0),
      netUsed: new BigNumber(0),
      netLimit: new BigNumber(0),
      energyUsed: new BigNumber(energyUsed),
      energyLimit: new BigNumber(energyLimit),
    }) as NetInfo;

  const providerStatus = (orderStatus: string) =>
    mockedMyPayOrder.mockResolvedValue({
      data: [purchaseOrder({ orderStatus })],
      pagination: { page: 1, pageSize: 50, total: 1 },
    } as never);

  const ref = { orderId: "order-1", payerAddress: request.payerAddress };
  const target = { receiverAddress: request.receiverAddress, energyNeeded: 1000n };
  const config = tronifyConfig();

  beforeEach(() => {
    jest.useFakeTimers();
    mockedGetTronAccountNetwork.mockReset();
    mockedMyPayOrder.mockReset();
  });
  afterEach(() => jest.useRealTimers());

  test("resolves once the receiver's on-chain available energy covers energyNeeded", async () => {
    mockedGetTronAccountNetwork
      .mockResolvedValueOnce(netInfo(0))
      .mockResolvedValueOnce(netInfo(200, 100))
      .mockResolvedValueOnce(netInfo(1200, 100));
    providerStatus("wait_sale");
    const p = awaitEnergyDelivery(mockLogger, config, ref, target, {
      intervalMs: 10,
      timeoutMs: 1000,
    });
    await jest.advanceTimersByTimeAsync(30);
    await expect(p).resolves.toBeUndefined();
  });

  test("does NOT resolve on the provider reporting delivered — only the on-chain threshold releases TX-C", async () => {
    mockedGetTronAccountNetwork.mockResolvedValue(netInfo(100));
    providerStatus("complete");
    const p = awaitEnergyDelivery(mockLogger, config, ref, target, {
      intervalMs: 10,
      timeoutMs: 50,
      paymentTxId: "txA",
    });
    const assertion = expect(p).rejects.toBeInstanceOf(EnergyDelegationTimeoutError);
    await jest.advanceTimersByTimeAsync(80);
    await assertion;
  });

  test("fails fast when the provider reports the order failed before energy lands", async () => {
    mockedGetTronAccountNetwork.mockResolvedValue(netInfo(0));
    providerStatus("timeout");
    const p = awaitEnergyDelivery(mockLogger, config, ref, target, {
      intervalMs: 10,
      timeoutMs: 1000,
    });
    await expect(p).rejects.toBeInstanceOf(TronifyApiError);
  });

  test("skips the advisory provider call once energy is already on-chain", async () => {
    mockedGetTronAccountNetwork.mockResolvedValue(netInfo(5000));
    const p = awaitEnergyDelivery(mockLogger, config, ref, target, {
      intervalMs: 10,
      timeoutMs: 1000,
    });
    await expect(p).resolves.toBeUndefined();
    expect(mockedMyPayOrder).not.toHaveBeenCalled();
  });

  test("a provider-status outage does not abort a delivery the on-chain read then confirms", async () => {
    mockedGetTronAccountNetwork
      .mockResolvedValueOnce(netInfo(0))
      .mockResolvedValueOnce(netInfo(0))
      .mockResolvedValueOnce(netInfo(0))
      .mockResolvedValueOnce(netInfo(0))
      .mockResolvedValueOnce(netInfo(0))
      .mockResolvedValueOnce(netInfo(0))
      .mockResolvedValue(netInfo(2000));
    mockedMyPayOrder.mockRejectedValue(new Error("provider status 503"));
    const p = awaitEnergyDelivery(mockLogger, config, ref, target, {
      intervalMs: 10,
      timeoutMs: 1000,
    });
    await jest.advanceTimersByTimeAsync(100);
    await expect(p).resolves.toBeUndefined();
  });
});

describe("isEnergyDeliveredOnChain (one-shot gate for reconcile paths)", () => {
  type NetInfo = Awaited<ReturnType<typeof getTronAccountNetwork>>;
  const netInfo = (energyLimit: number, energyUsed = 0): NetInfo =>
    ({
      family: "tron",
      freeNetUsed: new BigNumber(0),
      freeNetLimit: new BigNumber(0),
      netUsed: new BigNumber(0),
      netLimit: new BigNumber(0),
      energyUsed: new BigNumber(energyUsed),
      energyLimit: new BigNumber(energyLimit),
    }) as NetInfo;

  const target = { receiverAddress: request.receiverAddress, energyNeeded: 1000n };
  const config = tronifyConfig();

  beforeEach(() => mockedGetTronAccountNetwork.mockReset());

  test("true once available energy covers energyNeeded, false while it does not", async () => {
    mockedGetTronAccountNetwork.mockResolvedValueOnce(netInfo(1200, 100));
    await expect(isEnergyDeliveredOnChain(mockLogger, config, target)).resolves.toBe(true);
    mockedGetTronAccountNetwork.mockResolvedValueOnce(netInfo(900));
    await expect(isEnergyDeliveredOnChain(mockLogger, config, target)).resolves.toBe(false);
  });
});
