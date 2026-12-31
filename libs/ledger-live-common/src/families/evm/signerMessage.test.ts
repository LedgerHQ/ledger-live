import { fail, AssertionError } from "assert";
import { Account } from "@ledgerhq/types-live";
import { concat, of, throwError } from "rxjs";
import { prepareBinaryMessageToSign, prepareMessageToSign, signMessage } from "./signerMessage";

const keccakHelloHash = "1c8aff950685c2ed4bc3174f3472287b56d9517b9c948127319a09a7a36deac8";

const signPersonalMessage = jest.fn(() =>
  concat(
    of({ type: "signer.evm.signing" }),
    of({ type: "signer.evm.signed", value: { r: "01", s: "02", v: 27 } }),
  ),
);
const signEIP712Message = jest.fn(() =>
  concat(
    of({ type: "signer.evm.signing" }),
    of({ type: "signer.evm.signed", value: { r: "03", s: "04", v: 28 } }),
  ),
);
const signEIP712HashedMessage = jest.fn(() =>
  concat(
    of({ type: "signer.evm.signing" }),
    of({ type: "signer.evm.signed", value: { r: "07", s: "08", v: 27 } }),
  ),
);

const signerContextMock: any = async (_deviceId: string, fn: any) => {
  return fn({
    signPersonalMessage,
    signEIP712Message,
    signEIP712HashedMessage,
  });
};

const account = { freshAddressPath: "44'/60'/0'/0/0" } as unknown as Account;

const eip712message = {
  domain: {
    name: "Message Not In CAL",
    version: "1",
    chainId: 1,
    verifyingContract: "0xd007d007a0d06d4fbbf627410eade051fd66fc59",
    salt: "0x446f6f7420446f6f74206c657320746f6361726473206475205661756c740000",
  },
  types: {
    EIP712Domain: [
      { name: "name", type: "string" },
      { name: "version", type: "string" },
      { name: "chainId", type: "uint256" },
      { name: "verifyingContract", type: "address" },
      { name: "salt", type: "bytes32" },
    ],
    hello: [{ name: "foo", type: "string" }],
  },
  primaryType: "hello",
  message: {
    foo: "bar",
  },
};

describe("EVM Family", () => {
  describe("hw-signMessage.ts", () => {
    describe("prepareMessageToSign", () => {
      it("should parse a random stringified JSON message and still return an EIP191 message", () => {
        expect(
          prepareMessageToSign({ message: JSON.stringify({ randomMessage: "hello" }) }),
        ).toEqual({
          standard: "EIP191",
          message: JSON.stringify({ randomMessage: "hello" }),
        });
      });

      it("should parse a stringified JSON message and still return an EIP712 message", () => {
        expect(prepareMessageToSign({ message: JSON.stringify(eip712message) })).toEqual({
          standard: "EIP712",
          message: eip712message,
          domainHash: "0x471d9cd0511bdacb81977703f269a417092da548042b004ee44f250c077aefd6",
          hashStruct: "0x00ea67203532137e1166447586859962e977f0ce26dc2b53c2f5c9415665a52d",
        });
      });

      it("should return an EIP91 message with a basic string message", () => {
        expect(prepareMessageToSign({ message: "test message" })).toEqual({
          standard: "EIP191",
          message: "test message",
        });
      });
    });

    describe("prepareBinaryMessageToSign", () => {
      it("should keep the exact bytes and display them as 0x hex", () => {
        expect(prepareBinaryMessageToSign({ messageHex: keccakHelloHash })).toEqual({
          standard: "EIP191",
          message: `0x${keccakHelloHash}`,
          rawHex: keccakHelloHash,
        });
      });
    });

    describe("signMessage", () => {
      beforeEach(() => {
        jest.clearAllMocks();
      });

      it("should sign the exact raw bytes of a coherent EIP191 message with rawHex", async () => {
        await signMessage(signerContextMock)("", account, {
          standard: "EIP191",
          message: `0x${keccakHelloHash}`,
          rawHex: keccakHelloHash,
        });
        expect(signPersonalMessage).toHaveBeenCalledWith(account.freshAddressPath, keccakHelloHash);
      });

      it("should sign the hex of a text EIP191 message without rawHex", async () => {
        await signMessage(signerContextMock)("", account, {
          standard: "EIP191",
          message: "test message",
        });
        expect(signPersonalMessage).toHaveBeenCalledWith(
          account.freshAddressPath,
          Buffer.from("test message").toString("hex"),
        );
      });

      it.each([
        ["message differs from rawHex", "0xdeadbeef", "1c8aff95"],
        ["message has no 0x prefix", "1c8aff95", "1c8aff95"],
        ["rawHex has a 0x prefix", "0x0x1c8aff95", "0x1c8aff95"],
        ["rawHex has an odd length", "0x1c8", "1c8"],
        ["rawHex is not hex", "0xzz", "zz"],
      ])(
        "should reject with InconsistentEip191Message when %s",
        async (_label, message, rawHex) => {
          const error = await signMessage(signerContextMock)("", account, {
            standard: "EIP191",
            message,
            rawHex,
          }).catch(err => err);

          expect(error).toBeInstanceOf(Error);
          expect(error.name).toBe("InconsistentEip191Message");
          expect(signPersonalMessage).not.toHaveBeenCalled();
        },
      );

      it("should sign an EIP191 message", async () => {
        const result = await signMessage(signerContextMock)("", account, {
          standard: "EIP191",
          message: "test message",
        });
        expect(result).toEqual({
          rsv: {
            r: "01",
            s: "02",
            v: 27,
          },
          signature:
            "0x000000000000000000000000000000000000000000000000000000000000000100000000000000000000000000000000000000000000000000000000000000021b",
        });
        expect(signPersonalMessage).toHaveBeenCalled();
      });

      it("should sign an EIP712 message with signEIP712Message", async () => {
        const result = await signMessage(signerContextMock)("", account, {
          standard: "EIP712",
          message: eip712message,
          domainHash: "0x471d9cd0511bdacb81977703f269a417092da548042b004ee44f250c077aefd6",
          hashStruct: "0x00ea67203532137e1166447586859962e977f0ce26dc2b53c2f5c9415665a52d",
        });
        expect(result).toEqual({
          rsv: {
            r: "03",
            s: "04",
            v: 28,
          },
          signature:
            "0x000000000000000000000000000000000000000000000000000000000000000300000000000000000000000000000000000000000000000000000000000000041c",
        });
        expect(signEIP712Message).toHaveBeenCalled();
      });

      it("should sign an EIP712 message and fallback on signEIP712Message when signEIP712Message is not supported", async () => {
        signEIP712Message.mockImplementationOnce(() => {
          return throwError(() => {
            const error = new Error();
            (error as any).statusText = "INS_NOT_SUPPORTED";
            return error;
          });
        });

        const result = await signMessage(signerContextMock)("", account, {
          standard: "EIP712",
          message: eip712message,
          domainHash: "0x471d9cd0511bdacb81977703f269a417092da548042b004ee44f250c077aefd6",
          hashStruct: "0x00ea67203532137e1166447586859962e977f0ce26dc2b53c2f5c9415665a52d",
        });
        expect(result).toEqual({
          rsv: {
            r: "07",
            s: "08",
            v: 27,
          },
          signature:
            "0x000000000000000000000000000000000000000000000000000000000000000700000000000000000000000000000000000000000000000000000000000000081b",
        });
        expect(signEIP712HashedMessage).toHaveBeenCalled();
      });

      it("should throw for any other error", async () => {
        signEIP712Message.mockImplementationOnce(() => {
          return throwError(() => new Error());
        });

        try {
          await signMessage(signerContextMock)("", account, {
            standard: "EIP712",
            message: eip712message,
            domainHash: "0x471d9cd0511bdacb81977703f269a417092da548042b004ee44f250c077aefd6",
            hashStruct: "0x00ea67203532137e1166447586859962e977f0ce26dc2b53c2f5c9415665a52d",
          });
          fail("Promise should have been rejected");
        } catch (e) {
          if (e instanceof AssertionError) {
            throw e;
          }
          expect(e).toBeInstanceOf(Error);
        }
      });

      it("should throw for an unsupported message standard", async () => {
        try {
          await signMessage(signerContextMock)("", account, {
            message: "test",
          });
          fail("Promise should have been rejected");
        } catch (e) {
          if (e instanceof AssertionError) {
            throw e;
          }
          expect(e).toBeInstanceOf(Error);
          expect((e as Error).message).toEqual("Unsupported message standard");
        }
      });
    });
  });
});
