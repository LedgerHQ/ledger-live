import type Transport from "@ledgerhq/hw-transport";
import { createSigner } from "./signer";

const mockGetAddress = jest.fn();
const mockSign = jest.fn();

jest.mock("./setup", () => ({
  createSigner: () => ({
    getAddress: (...args: unknown[]) => mockGetAddress(...args),
    sign: (...args: unknown[]) => mockSign(...args),
  }),
}));

describe("polkadot generic signer", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("adapts getAddress to the generic framework shape", async () => {
    mockGetAddress.mockResolvedValueOnce({
      address: "15oF4uVJwmo4TdGW7VfQxNLavjCXviqxT9S1MgbjMNHr6Sp5",
      pubKey: "abcdef",
    });

    const signer = createSigner({} as Transport);
    const result = await signer.getAddress("44'/354'/0'/0'/0'", { verify: true });

    expect(result).toEqual({
      path: "44'/354'/0'/0'/0'",
      address: "15oF4uVJwmo4TdGW7VfQxNLavjCXviqxT9S1MgbjMNHr6Sp5",
      publicKey: "abcdef",
    });
    expect(mockGetAddress).toHaveBeenCalledWith("44'/354'/0'/0'/0'", 0, true);
  });

  it("parses crafted transaction and signs payload with metadataBlob", async () => {
    mockSign.mockResolvedValueOnce({ signature: "deadbeef", return_code: 0 });

    const serialized = JSON.stringify({
      unsigned: {
        address: "15oF4uVJwmo4TdGW7VfQxNLavjCXviqxT9S1MgbjMNHr6Sp5",
        blockHash: "0x1234",
        era: "0x00",
        genesisHash: "0x1234",
        method: "0x050300",
        nonce: 0,
        specVersion: "0x00000001",
        transactionVersion: "0x00000001",
        version: 4,
        mode: 1,
        metadataHash: "0x010203",
      },
      payload: "0x01020304",
      metadataBlob: "0xbeef",
    });

    const signer = createSigner({} as Transport);
    const sig = await signer.signTransaction("44'/354'/0'/0'/0'", serialized);

    expect(sig).toBe("deadbeef");
    expect(mockSign).toHaveBeenCalledWith(
      "44'/354'/0'/0'/0'",
      new Uint8Array([1, 2, 3, 4]),
      "0xbeef",
    );
  });
});
