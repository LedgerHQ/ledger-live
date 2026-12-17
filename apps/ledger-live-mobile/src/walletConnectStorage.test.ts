import { createMMKV } from "react-native-mmkv";
import walletConnectStorage from "./walletConnectStorage";

describe("walletConnectStorage", () => {
  const mmkv = jest.mocked(createMMKV).mock.results[0].value;

  afterEach(() => {
    mmkv.clearAll();
  });

  it("stores the WalletConnect entries in their own MMKV instance", async () => {
    await walletConnectStorage.setItem("wc@2:core:0.3:keychain", "{}");

    expect(createMMKV).toHaveBeenCalledWith({ id: "walletconnect" });
    expect(mmkv.getString("wc@2:core:0.3:keychain")).toBe("{}");
    await expect(walletConnectStorage.getItem("wc@2:core:0.3:keychain")).resolves.toBe("{}");
  });

  it("returns null for a missing key, like AsyncStorage", async () => {
    await expect(walletConnectStorage.getItem("missing")).resolves.toBeNull();
    await expect(walletConnectStorage.multiGet(["missing"])).resolves.toEqual([["missing", null]]);
  });

  it("lists, reads several and removes entries", async () => {
    await walletConnectStorage.setItem("a", "1");
    await walletConnectStorage.setItem("b", "2");

    await expect(walletConnectStorage.getAllKeys()).resolves.toEqual(["a", "b"]);
    await expect(walletConnectStorage.multiGet(["a", "b"])).resolves.toEqual([
      ["a", "1"],
      ["b", "2"],
    ]);

    await walletConnectStorage.removeItem("a");

    await expect(walletConnectStorage.getAllKeys()).resolves.toEqual(["b"]);
  });
});
