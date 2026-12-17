import MultiversX from "@ledgerhq/hw-app-multiversx";
import Transport from "@ledgerhq/hw-transport";
import { CHAIN_ID } from "@ledgerhq/coin-multiversx/constants";
import { getSigner } from "../../bridge/generic-coin-framework/signer";
import { esdtToken } from "./__mocks__/esdt.mock";
import multiversxSigner, { createSigner } from "./signer";

const INS = {
  getAddress: 0x03,
  setAddress: 0x05,
  sign: 0x07,
  provideESDTInfo: 0x08,
};

const PATH = "44'/508'/0'/0'/0'";
const UNSIGNED_TRANSACTION = '{"nonce":1,"value":"1"}';
const ADDRESS = "erd1qqqqqqqqqqqqqqqpqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqzllls8a5w6u";
const SIGNATURE_BYTES = Buffer.alloc(64, 0xab);
const SIGNATURE_HEX = SIGNATURE_BYTES.toString("hex");

function makeFakeTransport() {
  const send = jest.fn(
    async (_cla: number, ins: number, _p1?: number, _p2?: number, _data?: Buffer) => {
      if (ins === INS.sign) {
        return Buffer.concat([Buffer.from([64]), SIGNATURE_BYTES, Buffer.from([0x90, 0x00])]);
      }

      if (ins === INS.getAddress) {
        return Buffer.concat([Buffer.from([ADDRESS.length]), Buffer.from(ADDRESS)]);
      }

      return Buffer.alloc(0);
    },
  );

  const transport = { send, decorateAppAPIMethods: jest.fn() } as unknown as Transport;

  return { transport, send };
}

function getInstructions(send: jest.Mock) {
  return send.mock.calls.map(call => call[1]);
}

describe("multiversx signer", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe("signTransaction", () => {
    it("selects the address, then signs, for a native transfer", async () => {
      const { transport, send } = makeFakeTransport();

      const signature = await createSigner(transport).signTransaction(PATH, UNSIGNED_TRANSACTION);

      expect(getInstructions(send)).toEqual([INS.setAddress, INS.sign]);
      expect(signature).toBe(SIGNATURE_HEX);
    });

    it("selects the address again before each signature", async () => {
      const { transport, send } = makeFakeTransport();
      const signer = createSigner(transport);

      await signer.signTransaction(PATH, UNSIGNED_TRANSACTION);
      await signer.signTransaction(PATH, UNSIGNED_TRANSACTION);

      expect(getInstructions(send)).toEqual([INS.setAddress, INS.sign, INS.setAddress, INS.sign]);
    });

    it("sends the same APDUs and returns the same signature as the legacy sequence for an ESDT transfer", async () => {
      const legacy = makeFakeTransport();
      const app = new MultiversX(legacy.transport);
      await app.setAddress(PATH);
      await app.provideESDTInfo("USDC", "555344432d633736663166", 6, CHAIN_ID, "aabbcc");
      const legacyResult = await app.sign(PATH, UNSIGNED_TRANSACTION);

      const generic = makeFakeTransport();
      const signer = createSigner(generic.transport);
      const signature = await signer.signTransaction(PATH, UNSIGNED_TRANSACTION, {
        token: esdtToken,
      });

      expect(getInstructions(generic.send)).toEqual([
        INS.setAddress,
        INS.provideESDTInfo,
        INS.sign,
      ]);
      expect(generic.send.mock.calls).toEqual(legacy.send.mock.calls);
      expect(signature).toBe(legacyResult.signature);
    });
  });

  describe("getAddress", () => {
    it.each([
      [undefined, 0x00],
      [false, 0x00],
      [true, 0x01],
      [{ derivationMode: "" }, 0x00],
      [{ verify: false }, 0x00],
      [{ verify: true }, 0x01],
    ])("with %p sends display flag %p", async (options, display) => {
      const { transport, send } = makeFakeTransport();

      await createSigner(transport).getAddress(PATH, options as never);

      expect(send.mock.calls[0][2]).toBe(display);
    });
  });

  it("resolves through getSigner so the generic coin framework can reach it", async () => {
    await expect(getSigner("multiversx")).resolves.toBe(multiversxSigner);
  });
});
