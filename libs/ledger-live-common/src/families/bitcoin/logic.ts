// Expose only strict necessary coin-module logic to LLD and LLM
export { getSecp256k1Instance, setSecp256k1Instance } from "@ledgerhq/wallet-btc/crypto/secp256k1";

export { getUTXOStatus } from "@ledgerhq/coin-bitcoin/logic";
export { CASHADDR_GET_ADDRESS_PARAMS } from "@ledgerhq/coin-bitcoin/getAddressParams";
