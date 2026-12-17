import { createMMKV } from "react-native-mmkv";

const mmkv = createMMKV({ id: "walletconnect" });

const walletConnectStorage = {
  getItem: (key: string): Promise<string | null> => Promise.resolve(mmkv.getString(key) ?? null),
  setItem: (key: string, value: string): Promise<void> => {
    mmkv.set(key, value);
    return Promise.resolve();
  },
  removeItem: (key: string): Promise<void> => {
    mmkv.remove(key);
    return Promise.resolve();
  },
  getAllKeys: (): Promise<string[]> => Promise.resolve(mmkv.getAllKeys()),
  multiGet: (keys: readonly string[]): Promise<[string, string | null][]> =>
    Promise.resolve(keys.map(key => [key, mmkv.getString(key) ?? null])),
};

export default walletConnectStorage;
