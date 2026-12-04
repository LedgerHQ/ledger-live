import Eth, { RLP } from "@ledgerhq/hw-app-eth";
import {
  CeloAppFeeCurrencyNotRecognized,
  CeloAppPleaseEnableContractData,
  CeloAppTransactionSigningFailed,
} from "@ledgerhq/hw-app-eth/errors";
import { openTransportReplayer, RecordStore } from "@ledgerhq/hw-transport-mocker";
import Celo from "../src/Celo";
import ledgerServiceCelo from "../src/services/ledger";

const PATH = "44'/52752'/0'/0/0";
const RECIPIENT = "0x82ec3523f8a722694ca217ebfd95efbcadad77ee";
const FEE_CURRENCY = "0x48065fbbe25f71c9282ddf5e1cd6d6a887483d5e";
const TRANSFER_DATA =
  "0xa9059cbb00000000000000000000000082ec3523f8a722694ca217ebfd95efbcadad77ee0000000000000000000000000000000000000000000000000000000000000001";

const cip64Tx = ({ data = "0x", feeCurrency = "0x" }: { data?: string; feeCurrency?: string }) =>
  "7b" +
  RLP.encode([
    "0xa4ec",
    "0x01",
    "0x01",
    "0x02",
    "0x5208",
    RECIPIENT,
    "0x01",
    data,
    [],
    feeCurrency,
  ]).slice(2);

const descriptorFor = (address: string) =>
  `04${Buffer.from("USDT").toString("hex")}${address.slice(2)}000000060000a4ec3044022000`;

const emptyResolution = (erc20Tokens: string[] = []) => ({
  erc20Tokens,
  nfts: [],
  externalPlugin: [],
  plugin: [],
  domains: [],
});

const deviceRejection = { statusCode: 0x6a80 };

const signRejectedWith = async (
  error: Error,
  rawTxHex: string,
  resolution: Promise<ReturnType<typeof emptyResolution>>,
) => {
  jest.spyOn(ledgerServiceCelo, "resolveTransaction").mockReturnValue(resolution);
  jest.spyOn(Eth.prototype, "signTransaction").mockRejectedValue(error);
  const celo = new Celo(await openTransportReplayer(RecordStore.fromString("")));
  return celo.signTransaction(PATH, rawTxHex).catch(e => e);
};

describe("Celo signTransaction when the app rejects the data", () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it.each([
    ["no descriptor for it", () => Promise.resolve(emptyResolution())],
    ["only malformed descriptors", () => Promise.resolve(emptyResolution(["", "0455534454"]))],
    ["a failed resolution", () => Promise.reject(new Error("network down"))],
  ])("reports an unrecognized fee currency when it has %s", async (_case, resolution) => {
    jest.spyOn(console, "warn").mockImplementation(() => {});
    const original = new CeloAppPleaseEnableContractData("setting", deviceRejection);

    const error = await signRejectedWith(
      original,
      cip64Tx({ feeCurrency: FEE_CURRENCY }),
      resolution(),
    );

    expect(error).toBeInstanceOf(CeloAppFeeCurrencyNotRecognized);
    expect(error.feeCurrency).toBe(FEE_CURRENCY);
    expect(error.cause).toBe(original);
  });

  it("keeps the error when the fee currency was described to the device", async () => {
    const original = new CeloAppTransactionSigningFailed("failed", {
      statusWord: 0x6a80,
      blindSigningEnabled: true,
      cause: deviceRejection,
    });

    const error = await signRejectedWith(
      original,
      cip64Tx({ feeCurrency: FEE_CURRENCY }),
      Promise.resolve(emptyResolution([descriptorFor(FEE_CURRENCY)])),
    );

    expect(error).toBe(original);
  });

  it("doesn't point to the setting for a transaction without calldata", async () => {
    const original = new CeloAppPleaseEnableContractData("setting", deviceRejection);

    const error = await signRejectedWith(original, cip64Tx({}), Promise.resolve(emptyResolution()));

    expect(error).toBeInstanceOf(CeloAppTransactionSigningFailed);
    expect(error.statusWord).toBe(0x6a80);
    expect(error.blindSigningEnabled).toBe(false);
    expect(error.cause).toBe(deviceRejection);
  });

  it("recognizes the setting error by name, not by class identity", async () => {
    const fromAnotherCopy = Object.assign(new Error("setting"), {
      name: "CeloAppPleaseEnableContractData",
      cause: deviceRejection,
    });

    const error = await signRejectedWith(
      fromAnotherCopy,
      cip64Tx({}),
      Promise.resolve(emptyResolution()),
    );

    expect(error).toBeInstanceOf(CeloAppTransactionSigningFailed);
    expect(error.cause).toBe(deviceRejection);
  });

  it("points to the setting for a transaction with calldata", async () => {
    const original = new CeloAppPleaseEnableContractData("setting", deviceRejection);

    const error = await signRejectedWith(
      original,
      cip64Tx({ data: TRANSFER_DATA }),
      Promise.resolve(emptyResolution()),
    );

    expect(error).toBe(original);
  });

  it("keeps the error when the transaction can't be parsed", async () => {
    const original = new CeloAppPleaseEnableContractData("setting", deviceRejection);

    const error = await signRejectedWith(original, "7bff", Promise.resolve(emptyResolution()));

    expect(error).toBe(original);
  });

  it("keeps errors other than a data rejection", async () => {
    const original = new Error("UserRefusedOnDevice");

    const error = await signRejectedWith(
      original,
      cip64Tx({ feeCurrency: FEE_CURRENCY }),
      Promise.resolve(emptyResolution()),
    );

    expect(error).toBe(original);
  });
});
