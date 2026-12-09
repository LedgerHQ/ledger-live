import { BigNumber } from "@ethersproject/bignumber";
import { serialize as serializeTransaction } from "@ethersproject/transactions";
import { openTransportReplayer, RecordStore } from "@ledgerhq/hw-transport-mocker";
import { CeloAppPleaseEnableContractData, CeloAppTransactionSigningFailed } from "../src/errors";
import Eth from "../src/Eth";

const CELO_MAINNET = 42220;
const DERIVATION_PATH_HEX = "058000002c8000003c800000000000000000000000";
const CALLDATA = "0xa9059cbb";
const BLIND_SIGNING_OFF_OTHER_FLAGS_ON = "020118009000";

const celoTxHex = (data: string) =>
  serializeTransaction({
    to: "0x82ec3523f8a722694ca217ebfd95efbcadad77ee",
    nonce: 1,
    type: 2,
    maxPriorityFeePerGas: BigNumber.from("0x01"),
    maxFeePerGas: BigNumber.from("0x06a2bb7d00"),
    gasLimit: BigNumber.from("0x5208"),
    value: BigNumber.from("0x01"),
    data,
    chainId: CELO_MAINNET,
  }).slice(2);

const signApdu = (txHex: string) => {
  const payload = DERIVATION_PATH_HEX + txHex;
  const length = (payload.length / 2).toString(16).padStart(2, "0");
  return `=> e0040000${length}${payload}`;
};

const signRejectedWithConfig = async (configResponse: string, data = CALLDATA) => {
  const txHex = celoTxHex(data);
  const store = RecordStore.fromString(
    [signApdu(txHex), "<= 6a80", "=> e006000000", `<= ${configResponse}`].join("\n"),
  );
  const transport = await openTransportReplayer(store);
  const send = jest.spyOn(transport, "send");
  const eth = new Eth(transport);
  const error = await eth.signTransaction("44'/60'/0'/0/0", txHex, null).catch(e => e);
  return { error, send };
};

describe("Celo transaction rejected with 0x6a80", () => {
  it("points to the setting when blind signing is off", async () => {
    const { error } = await signRejectedWithConfig(BLIND_SIGNING_OFF_OTHER_FLAGS_ON);

    expect(error).toBeInstanceOf(CeloAppPleaseEnableContractData);
    expect(error.message).toBe(
      "Please enable Blind signing in the Celo app Settings (code: 0x6a80, blind signing: off)",
    );
    expect(error.cause).toMatchObject({ statusCode: 0x6a80 });
  });

  it("reads the setting with a 3 s deadline", async () => {
    const { send } = await signRejectedWithConfig(BLIND_SIGNING_OFF_OTHER_FLAGS_ON);

    expect(send).toHaveBeenCalledWith(0xe0, 0x06, 0x00, 0x00, undefined, undefined, {
      abortTimeoutMs: 3000,
    });
  });

  it("doesn't point to the setting for a transaction without calldata", async () => {
    const { error } = await signRejectedWithConfig(BLIND_SIGNING_OFF_OTHER_FLAGS_ON, "0x");

    expect(error).toBeInstanceOf(CeloAppTransactionSigningFailed);
    expect(error.message).toBe(
      "The Celo app couldn't sign this transaction (code: 0x6a80, blind signing: off)",
    );
    expect(error.blindSigningEnabled).toBe(false);
    expect(error.cause).toMatchObject({ statusCode: 0x6a80 });
  });

  it("doesn't point to the setting when blind signing is on", async () => {
    const { error } = await signRejectedWithConfig("010118009000");

    expect(error).toBeInstanceOf(CeloAppTransactionSigningFailed);
    expect(error.message).toBe(
      "The Celo app couldn't sign this transaction (code: 0x6a80, blind signing: on)",
    );
    expect(error.statusWord).toBe(0x6a80);
    expect(error.statusCode).toBeUndefined();
    expect(error.blindSigningEnabled).toBe(true);
    expect(error.cause).toMatchObject({ statusCode: 0x6a80 });
  });

  it.each([
    ["an error status", "6d00"],
    ["a three-byte configuration", "0101189000"],
  ])("doesn't point to the setting after %s", async (_name, configResponse) => {
    const { error } = await signRejectedWithConfig(configResponse);

    expect(error).toBeInstanceOf(CeloAppTransactionSigningFailed);
    expect(error.message).toBe(
      "The Celo app couldn't sign this transaction (code: 0x6a80, blind signing: unknown)",
    );
    expect(error.blindSigningEnabled).toBeUndefined();
  });
});
