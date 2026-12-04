import { BigNumber } from "@ethersproject/bignumber";
import { serialize as serializeTransaction } from "@ethersproject/transactions";
import { openTransportReplayer, RecordStore } from "@ledgerhq/hw-transport-mocker";
import { CeloAppPleaseEnableContractData, CeloAppTransactionSigningFailed } from "../src/errors";
import Eth from "../src/Eth";

const CELO_MAINNET = 42220;
const DERIVATION_PATH_HEX = "058000002c8000003c800000000000000000000000";

const txHex = serializeTransaction({
  to: "0x82ec3523f8a722694ca217ebfd95efbcadad77ee",
  nonce: 1,
  type: 2,
  maxPriorityFeePerGas: BigNumber.from("0x01"),
  maxFeePerGas: BigNumber.from("0x06a2bb7d00"),
  gasLimit: BigNumber.from("0x5208"),
  value: BigNumber.from("0x01"),
  data: "0x",
  chainId: CELO_MAINNET,
}).slice(2);

const signApdu = () => {
  const payload = DERIVATION_PATH_HEX + txHex;
  const length = (payload.length / 2).toString(16).padStart(2, "0");
  return `=> e0040000${length}${payload}`;
};

const signRejectedWithConfig = async (configResponse: string) => {
  const store = RecordStore.fromString(
    [signApdu(), "<= 6a80", "=> e006000000", `<= ${configResponse}`].join("\n"),
  );
  const eth = new Eth(await openTransportReplayer(store));
  return eth.signTransaction("44'/60'/0'/0/0", txHex, null).catch(e => e);
};

describe("Celo transaction rejected with 0x6a80", () => {
  it("points to the setting when blind signing is off", async () => {
    const error = await signRejectedWithConfig("000118009000");

    expect(error).toBeInstanceOf(CeloAppPleaseEnableContractData);
    expect(error.message).toBe(
      "Please enable Blind signing in the Celo app Settings (code: 0x6a80, blind signing: off)",
    );
    expect(error.cause).toMatchObject({ statusCode: 0x6a80 });
  });

  it("doesn't point to the setting when blind signing is on", async () => {
    const error = await signRejectedWithConfig("010118009000");

    expect(error).toBeInstanceOf(CeloAppTransactionSigningFailed);
    expect(error.message).toBe(
      "The Celo app couldn't sign this transaction (code: 0x6a80, blind signing: on)",
    );
    expect(error.statusWord).toBe(0x6a80);
    expect(error.statusCode).toBeUndefined();
    expect(error.blindSigningEnabled).toBe(true);
    expect(error.cause).toMatchObject({ statusCode: 0x6a80 });
  });

  it("doesn't point to the setting when the configuration can't be read", async () => {
    const error = await signRejectedWithConfig("6d00");

    expect(error).toBeInstanceOf(CeloAppTransactionSigningFailed);
    expect(error.message).toBe(
      "The Celo app couldn't sign this transaction (code: 0x6a80, blind signing: unknown)",
    );
    expect(error.blindSigningEnabled).toBeUndefined();
  });
});
