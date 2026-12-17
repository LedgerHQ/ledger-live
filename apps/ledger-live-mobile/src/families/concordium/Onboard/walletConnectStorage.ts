import { createMMKV } from "react-native-mmkv";
import { createWalletConnectStorage } from "@ledgerhq/coin-concordium/network/walletConnectStorage";

export const walletConnectStorage = createWalletConnectStorage(createMMKV({ id: "walletconnect" }));
