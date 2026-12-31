import { Address } from "@multiversx/sdk-core/out";
import { ESDT_CONTRACT_ADDRESS_HEX } from "@multiversx/sdk-core/out/constants";
import BigNumber from "bignumber.js";

export const TRANSACTION_OPTIONS_TX_HASH_SIGN = 0b0001;
export const TRANSACTION_VERSION_DEFAULT = 2;
export const METACHAIN_SHARD = 4294967295;
export const PROTOCOL_REWARD_SENDER = String(METACHAIN_SHARD);
export const MAX_PAGINATION_SIZE = 50;
export const MAX_PAGINATION_RESULT_WINDOW = 10000;
export const GAS = {
  ESDT_TRANSFER: 500000,
  DELEGATE: 75000000,
  CLAIM: 6000000,
};
export const GAS_PRICE = 1000000000;
export const MIN_GAS_LIMIT = 50000;
export const GAS_PER_DATA_BYTE = 1500;
export const GAS_PRICE_MODIFIER = 0.01;
export const CHAIN_ID = "1";
export const MIN_DELEGATION_AMOUNT: BigNumber = new BigNumber("1000000000000000000");
export const DECIMALS_LIMIT = 18;

export const MULTIVERSX_EXPLORER_URL = "https://explorer.multiversx.com";
export const ESDT_SYSTEM_SC_BECH32 = Address.fromHex(ESDT_CONTRACT_ADDRESS_HEX).toBech32();
export const MULTIVERSX_STAKING_POOL =
  "erd1qqqqqqqqqqqqqqqpqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqplllst77y4l";
export const MULTIVERSX_LEDGER_VALIDATOR_ADDRESS = "";
export const MULTIVERSX_DUMMY_ADDRESS =
  "erd1sqhjrtmsn5yjk6w85099p8v0ly0g8z9pxeqe5dvu5rlf2n7vq3vqytny9g";

// Changing this refetches the ESDT and the EGLD history: getAccountShape reads a different hash as a generic bridge sync.
// Accounts synced before ESDT operations got `hasFailed` store them wrong.
export const SYNC_HASH = "1";
