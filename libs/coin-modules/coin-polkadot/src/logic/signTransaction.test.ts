import type { TypeRegistry } from "@polkadot/types";
import { hexToU8a, u8aToHex } from "@polkadot/util";
import type { PolkadotCoinConfig } from "../config";
import type { TransactionPayloadInfo } from "../types";
import {
  parseCraftedTransaction,
  resolveSignPayload,
  serializeCraftedTransaction,
} from "./signTransaction";

const mockGetMetadata = jest.fn();
jest.mock("../network", () => ({
  getMetadata: (...args: unknown[]) => mockGetMetadata(...args),
}));

const config = {} as PolkadotCoinConfig;
const EXTRA = "c0ffee";

const unsigned = {
  address: "sender",
  method: "0x0a0b",
  specVersion: "0x01000000",
  transactionVersion: "0x02000000",
  genesisHash: "0xaa",
  blockHash: "0xbb",
  metadataHash: new Uint8Array([0]),
  version: 4,
} as unknown as TransactionPayloadInfo;

const signedData = (u: TransactionPayloadInfo) =>
  "0x01000000" + "02000000" + "aa" + "bb" + u8aToHex(u.metadataHash).slice(2);

const registry = {
  createType: (_type: string, u: TransactionPayloadInfo) => ({
    toU8a: () => hexToU8a(u.method + EXTRA + signedData(u).slice(2)),
  }),
} as unknown as TypeRegistry;

describe("resolveSignPayload", () => {
  it("asks the node for the metadata hash, then for the blob of the payload that commits to it", async () => {
    mockGetMetadata
      .mockResolvedValueOnce({ metadataHash: "0x1234", metadataBlob: "0xdraft" })
      .mockResolvedValueOnce({ metadataHash: "0x9999", metadataBlob: "0xblob" });

    const result = await resolveSignPayload(config, { unsigned, registry }, "polkadot");

    expect(mockGetMetadata.mock.calls).toEqual([
      [config, "0x0a0b", `0x${EXTRA}`, "0x0100000002000000aabb00", "polkadot"],
      [config, "0x0a0b", `0x${EXTRA}`, "0x0100000002000000aabb011234", "polkadot"],
    ]);
    expect(u8aToHex(result.unsigned.metadataHash)).toBe("0x011234");
    expect(u8aToHex(result.payload)).toBe(`0x0a0b${EXTRA}0100000002000000aabb011234`);
    expect(result.metadataBlob).toBe("0xblob");
    expect(u8aToHex(unsigned.metadataHash)).toBe("0x00");
  });
});

describe("crafted transaction serialization", () => {
  it("parses back what it serializes", () => {
    const payload = new Uint8Array([1, 2, 3]);

    const parsed = parseCraftedTransaction(
      serializeCraftedTransaction(unsigned, payload, "0xblob"),
    );

    expect(parsed).toEqual({ unsigned, payload, metadataBlob: "0xblob" });
  });

  it.each([
    ["a missing payload", '{"unsigned":{}}'],
    [
      "a non-hex metadata hash",
      '{"unsigned":{"metadataHash":1},"payload":"0x","metadataBlob":"0x"}',
    ],
  ])("rejects %s", (_name, serialized) => {
    expect(() => parseCraftedTransaction(serialized)).toThrow(
      "Invalid crafted Polkadot transaction payload",
    );
  });
});
