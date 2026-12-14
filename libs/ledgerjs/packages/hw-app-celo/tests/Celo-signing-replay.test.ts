import { RLP } from "@ledgerhq/hw-app-eth";
import {
  CeloAppPleaseEnableContractData,
  CeloAppTransactionSigningFailed,
} from "@ledgerhq/hw-app-eth/errors";
import { byContractAddressAndChainId } from "@ledgerhq/hw-app-eth/services/ledger/erc20";
import Transport from "@ledgerhq/hw-transport";
import Celo from "../src/Celo";
import { CeloAppFeeCurrencyNotRecognized } from "../src/errors";
import { additionalErc20SignaturesBlob } from "../src/services/ledger/data";

const PATH = "44'/52752'/0'/0/0";
const CELO_MAINNET = 42220;
const RECIPIENT = "0x82ec3523f8a722694ca217ebfd95efbcadad77ee";
const USDT_IN_CELO_BLOB = "0x0e2a3e05bc9a16f5292a6170456a710cb89c6f72";
const UNKNOWN_TOKEN = "0x1111111111111111111111111111111111111111";
const USDT_TRANSFER_DATA =
  "0xa9059cbb00000000000000000000000082ec3523f8a722694ca217ebfd95efbcadad77ee0000000000000000000000000000000000000000000000000000000000000001";
const NO_NETWORK = { cryptoassetsBaseURL: null, calServiceURL: null, pluginBaseURL: null };

const INS_SIGN = 0x04;
const INS_CONFIGURATION = 0x06;
const INS_PROVIDE_ERC20 = 0x0a;
const APDU_HEADER_LENGTH = 5;

const SETTING_OFF = "00011800";
const SETTING_ON = "01011800";

class CeloAppRejectingData extends Transport {
  readonly apdus: Buffer[] = [];

  constructor(private readonly configuration: string) {
    super();
  }

  override async exchange(apdu: Buffer): Promise<Buffer> {
    this.apdus.push(apdu);
    const instruction = apdu[1];
    if (instruction === INS_SIGN) return Buffer.from("6a80", "hex");
    if (instruction === INS_CONFIGURATION) return Buffer.from(`${this.configuration}9000`, "hex");
    return Buffer.from("9000", "hex");
  }

  providedDescriptors(): string[] {
    return this.apdus
      .filter(apdu => apdu[1] === INS_PROVIDE_ERC20)
      .map(apdu => apdu.subarray(APDU_HEADER_LENGTH).toString("hex"));
  }
}

const cip64Transfer = (feeCurrency: string) =>
  "7b" +
  RLP.encode([
    "0xa4ec",
    "0x01",
    "0x01",
    "0x02",
    "0x5208",
    RECIPIENT,
    "0x01",
    "0x",
    [],
    feeCurrency,
  ]).slice(2);

const eip1559 = (to: string, data: string) =>
  "02" + RLP.encode(["0xa4ec", "0x01", "0x01", "0x02", "0x5208", to, "0x01", data, []]).slice(2);

const sign = async (rawTxHex: string, configuration: string) => {
  const transport = new CeloAppRejectingData(configuration);
  const celo = new Celo(transport, undefined, NO_NETWORK);
  const error = await celo.signTransaction(PATH, rawTxHex).catch(e => e);
  return { error, providedDescriptors: transport.providedDescriptors() };
};

describe("Celo signing rejected by the Celo app with 0x6a80", () => {
  it("reports a fee token it has no descriptor for", async () => {
    const { error, providedDescriptors } = await sign(cip64Transfer(UNKNOWN_TOKEN), SETTING_ON);

    expect(providedDescriptors).toEqual([]);
    expect(error).toBeInstanceOf(CeloAppFeeCurrencyNotRecognized);
    expect(error.feeCurrency).toBe(UNKNOWN_TOKEN);
    expect(error.cause).toBeInstanceOf(CeloAppTransactionSigningFailed);
  });

  it("doesn't point to the setting for a described fee token without calldata", async () => {
    const { error, providedDescriptors } = await sign(
      cip64Transfer(USDT_IN_CELO_BLOB),
      SETTING_OFF,
    );

    const usdtDescriptor = byContractAddressAndChainId(
      USDT_IN_CELO_BLOB,
      CELO_MAINNET,
      additionalErc20SignaturesBlob,
    );

    expect(usdtDescriptor?.ticker).toBe("USDT");
    expect(providedDescriptors).toEqual([usdtDescriptor?.data.toString("hex")]);
    expect(error).toBeInstanceOf(CeloAppTransactionSigningFailed);
    expect(error.blindSigningEnabled).toBe(false);
    expect(error.cause).toMatchObject({ statusCode: 0x6a80 });
  });

  it("points to the setting for a token transfer with blind signing off", async () => {
    const { error } = await sign(eip1559(USDT_IN_CELO_BLOB, USDT_TRANSFER_DATA), SETTING_OFF);

    expect(error).toBeInstanceOf(CeloAppPleaseEnableContractData);
    expect(error.cause).toMatchObject({ statusCode: 0x6a80 });
  });

  it("keeps the generic failure for a native-fee transfer with blind signing on", async () => {
    const { error } = await sign(eip1559(RECIPIENT, "0x"), SETTING_ON);

    expect(error).toBeInstanceOf(CeloAppTransactionSigningFailed);
    expect(error).not.toBeInstanceOf(CeloAppPleaseEnableContractData);
    expect(error.blindSigningEnabled).toBe(true);
  });
});
