import { openTransportReplayer, RecordStore } from "@ledgerhq/hw-transport-mocker";
import MultiversX from "./MultiversX";

describe("MultiversX", () => {
  describe("provideESDTInfo", () => {
    it("sends the descriptor of a token with zero decimals", async () => {
      const transport = await openTransportReplayer(
        RecordStore.fromString(`
          => ed08000014034e46540a4e46542d616263646566000131abcd
          <= 9000
        `),
      );

      await expect(
        new MultiversX(transport).provideESDTInfo("NFT", "NFT-abcdef", 0, "1", "abcd"),
      ).resolves.toBeDefined();
    });

    it("rejects a descriptor without decimals", async () => {
      const transport = await openTransportReplayer(new RecordStore());

      await expect(
        new MultiversX(transport).provideESDTInfo("NFT", "NFT-abcdef", undefined, "1", "abcd"),
      ).rejects.toThrow("Invalid ESDT token credentials!");
    });
  });
});
