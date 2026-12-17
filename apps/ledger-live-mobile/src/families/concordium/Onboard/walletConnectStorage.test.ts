import { createMMKV } from "react-native-mmkv";
import { walletConnectStorage } from "./walletConnectStorage";

describe("walletConnectStorage", () => {
  const mmkv = jest.mocked(createMMKV).mock.results[0].value;

  it("keeps WalletConnect data as JSON in its own MMKV instance", async () => {
    await walletConnectStorage.setItem("wc@2:core:0.3//pairing", [{ topic: "abc" }]);

    expect(createMMKV).toHaveBeenCalledWith({ id: "walletconnect" });
    expect(mmkv.getString("wc@2:core:0.3//pairing")).toBe('[{"topic":"abc"}]');
    await expect(walletConnectStorage.getItem("wc@2:core:0.3//pairing")).resolves.toEqual([
      { topic: "abc" },
    ]);
    await expect(walletConnectStorage.getKeys()).resolves.toEqual(["wc@2:core:0.3//pairing"]);

    await walletConnectStorage.removeItem("wc@2:core:0.3//pairing");

    expect(mmkv.contains("wc@2:core:0.3//pairing")).toBe(false);
  });
});
