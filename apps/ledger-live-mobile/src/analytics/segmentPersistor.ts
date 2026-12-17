import type { Persistor } from "@segment/sovran-react-native";
import { createMMKV } from "react-native-mmkv";

const mmkv = createMMKV({ id: "segment" });

/** Persists the Segment client state in MMKV, in place of its default AsyncStorage persistor. */
export const segmentPersistor: Persistor = {
  get<T>(key: string) {
    const value = mmkv.getString(key);
    if (value === undefined) return Promise.resolve(undefined);
    try {
      return Promise.resolve(JSON.parse(value) as T);
    } catch {
      // A rejected get never initializes the Segment store, so a corrupted value restarts it empty.
      return Promise.resolve(undefined);
    }
  },
  set<T>(key: string, state: T) {
    mmkv.set(key, JSON.stringify(state));
    return Promise.resolve();
  },
};
