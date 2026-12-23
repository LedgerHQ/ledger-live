import BigNumber from "bignumber.js";
import { fromOperationExtraRaw, toOperationExtraRaw } from "./serialization";
import type { AlgorandOperationExtra, AlgorandOperationExtraRaw } from "./types";

describe("serialization", () => {
  describe("fromOperationExtraRaw", () => {
    it("should convert operation extra raw with all fields", () => {
      const extraRaw: AlgorandOperationExtraRaw = {
        rewards: "1000000",
        memo: "test memo",
        assetId: "12345",
      };

      const result = fromOperationExtraRaw(extraRaw);

      expect(result.rewards).toBeInstanceOf(BigNumber);
      expect(result.rewards?.toString()).toBe("1000000");
      expect(result.memo).toBe("test memo");
      expect(result.assetId).toBe("12345");
    });

    it("should handle partial extra raw with only rewards", () => {
      const extraRaw: AlgorandOperationExtraRaw = {
        rewards: "500000",
      };

      const result = fromOperationExtraRaw(extraRaw);

      expect(result.rewards?.toString()).toBe("500000");
      expect(result.memo).toBeUndefined();
      expect(result.assetId).toBeUndefined();
    });

    it("should handle partial extra raw with only memo", () => {
      const extraRaw: AlgorandOperationExtraRaw = {
        memo: "just a memo",
      };

      const result = fromOperationExtraRaw(extraRaw);

      expect(result.rewards).toBeUndefined();
      expect(result.memo).toBe("just a memo");
      expect(result.assetId).toBeUndefined();
    });

    it("should handle partial extra raw with only assetId", () => {
      const extraRaw: AlgorandOperationExtraRaw = {
        assetId: "67890",
      };

      const result = fromOperationExtraRaw(extraRaw);

      expect(result.rewards).toBeUndefined();
      expect(result.memo).toBeUndefined();
      expect(result.assetId).toBe("67890");
    });

    it("should return empty object for non-algorand extra", () => {
      const extraRaw = { someOtherField: "value" };

      const result = fromOperationExtraRaw(extraRaw);

      expect(result).toEqual({});
    });
  });

  describe("toOperationExtraRaw", () => {
    it("should convert operation extra with all fields", () => {
      const extra: AlgorandOperationExtra = {
        rewards: new BigNumber("2000000"),
        memo: "outgoing memo",
        assetId: "11111",
      };

      const result = toOperationExtraRaw(extra);

      expect(result.rewards).toBe("2000000");
      expect(result.memo).toBe("outgoing memo");
      expect(result.assetId).toBe("11111");
    });

    it("should handle partial extra with only rewards", () => {
      const extra: AlgorandOperationExtra = {
        rewards: new BigNumber("750000"),
      };

      const result = toOperationExtraRaw(extra);

      expect(result.rewards).toBe("750000");
      expect(result.memo).toBeUndefined();
      expect(result.assetId).toBeUndefined();
    });

    it("should handle partial extra with only memo", () => {
      const extra: AlgorandOperationExtra = {
        memo: "only memo here",
      };

      const result = toOperationExtraRaw(extra);

      expect(result.rewards).toBeUndefined();
      expect(result.memo).toBe("only memo here");
      expect(result.assetId).toBeUndefined();
    });

    it("should return empty object for non-algorand extra", () => {
      const extra = { someOtherField: "value" };

      const result = toOperationExtraRaw(extra);

      expect(result).toEqual({});
    });
  });

  describe("round-trip operation extra serialization", () => {
    it("should preserve data through toRaw and fromRaw", () => {
      const original: AlgorandOperationExtra = {
        rewards: new BigNumber("3000000"),
        memo: "round trip memo",
        assetId: "99999",
      };

      const raw = toOperationExtraRaw(original);
      const restored = fromOperationExtraRaw(raw);

      expect(restored.rewards?.toString()).toBe(original.rewards?.toString());
      expect(restored.memo).toBe(original.memo);
      expect(restored.assetId).toBe(original.assetId);
    });
  });
});
