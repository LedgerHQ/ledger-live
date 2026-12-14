import suiAPI from "../network";
import { makeResolvedContext } from "../test/context";
import { broadcast } from "./broadcast";

const context = makeResolvedContext();

// Mock the suiAPI
jest.mock("../network", () => ({
  __esModule: true,
  default: {
    executeTransactionBlock: jest
      .fn()
      .mockResolvedValue({ digest: "test-digest", effects: { status: { status: "success" } } }),
  },
}));

describe("broadcast", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe("with string input", () => {
    it("should correctly extract transaction and signature and broadcast", async () => {
      // Mock transaction string with 4-byte length prefix
      // Example: "0010" (length 16 in hex) + "1234567890" (raw tx) + "abcdef" (signature)
      const mockTransaction = "000a1234567890abcdef";

      const result = await broadcast(context, mockTransaction);

      expect(result).toBe("test-digest");
      expect(suiAPI.executeTransactionBlock).toHaveBeenCalledWith(context, {
        transactionBlock: "1234567890",
        signature: "abcdef",
      });
    });

    it("should not call executeTransactionBlock if format is not hex", async () => {
      const mockTransaction = "000g1234567890abcdef";

      await expect(broadcast(context, mockTransaction)).rejects.toThrow(
        "sui: invalid serialized transaction payload for broadcast",
      );
      expect(suiAPI.executeTransactionBlock).toHaveBeenCalledTimes(0);
    });

    it("should not call executeTransactionBlock if format is incorrect", async () => {
      const mockTransaction = "000a1";

      await expect(broadcast(context, mockTransaction)).rejects.toThrow(
        "sui: invalid serialized transaction payload for broadcast",
      );
      expect(suiAPI.executeTransactionBlock).toHaveBeenCalledTimes(0);
    });
  });

  describe("with params input", () => {
    it("should forward params unchanged", async () => {
      const mockParams = { transactionBlock: "test-block", signature: "test-signature" };

      const result = await broadcast(context, mockParams);

      expect(result).toBe("test-digest");
      expect(suiAPI.executeTransactionBlock).toHaveBeenCalledWith(context, mockParams);
    });

    it("should throw when executeTransactionBlock returns no digest", async () => {
      const mockParams = { transactionBlock: "test-block", signature: "test-signature" };

      jest.mocked(suiAPI.executeTransactionBlock).mockResolvedValueOnce(
        // @ts-expect-error digest omitted on purpose (empty-response guard)
        {},
      );

      await expect(broadcast(context, mockParams)).rejects.toThrow(
        "sui: broadcast returned no transaction digest",
      );
    });

    it("should throw when RPC returns digest but execution status is failure", async () => {
      const mockParams = { transactionBlock: "test-block", signature: "test-signature" };

      jest.mocked(suiAPI.executeTransactionBlock).mockResolvedValueOnce({
        digest: "4fwBGMM9Nfc8rbiGfcn7469cvrqetYgik6pLiVCYg4Ud",
        effects: {
          status: {
            status: "failure",
            error: "InsufficientCoinBalance in command 0",
          },
        },
      } as Awaited<ReturnType<typeof suiAPI.executeTransactionBlock>>);

      await expect(broadcast(context, mockParams)).rejects.toThrow(
        "sui: broadcast execution failed: InsufficientCoinBalance in command 0",
      );
    });
  });
});
