import {
  actionInput,
  appAndVersionResponse,
  commandError,
  commandFailure,
  commandSuccess,
  intentCompleted,
  legacyApdu,
  liveDmkLoggerLine,
  openAppApdu,
  SESSION_TAG,
  sendCommand,
  sentApdu,
  structuredExchange,
  textReceived,
  transportReceived,
  transportSent,
  willSend,
  type LogLine,
} from "./logBuilders";
import { LOG_FORMAT_FIXTURE } from "./registryFixture";

export const OK = "9000";
export const GET_APP_AND_VERSION = "b001000000";
export const BOLOS_RESPONSE = appAndVersionResponse("BOLOS", "1.1.0");
export const ETHEREUM_RESPONSE = appAndVersionResponse("Ethereum", "1.13.0");
export const SOLANA_RESPONSE = appAndVersionResponse("Solana", "1.4.0");
export const LITECOIN_RESPONSE = appAndVersionResponse("Litecoin", "2.4.1");
export const EXCHANGE_RESPONSE = appAndVersionResponse("Exchange", "4.0.0");
export const GET_APP_CONFIGURATION = "e006000000";
export const APP_CONFIGURATION_RESPONSE = "010102039000";
export const SIGN_FIRST_CHUNK = "e0040000050102030405";
export const SIGN_SECOND_CHUNK = "e004800003aabbcc";
export const SIGN_LAST_CHUNK = "e004800002ddee";
export const REJECTED = "6985";

export const desktopEthereumSignRejected: LogLine[] = [
  sendCommand("getAppAndVersion"),
  willSend(GET_APP_AND_VERSION),
  transportSent(GET_APP_AND_VERSION),
  transportReceived(BOLOS_RESPONSE),
  structuredExchange("s1", GET_APP_AND_VERSION, BOLOS_RESPONSE),
  commandSuccess({ name: "BOLOS", version: "1.1.0" }),
  intentCompleted(),
  actionInput("[SignerEth] [SignTransactionDeviceAction]", { derivationPath: "44'/60'/0'/0/0" }),
  ...sentApdu("s1", GET_APP_AND_VERSION, BOLOS_RESPONSE),
  ...sentApdu("s1", openAppApdu("Ethereum"), OK),
  ...sentApdu("s2", GET_APP_AND_VERSION, ETHEREUM_RESPONSE),
  ...sentApdu("s2", GET_APP_CONFIGURATION, APP_CONFIGURATION_RESPONSE),
  ...sentApdu("s2", SIGN_FIRST_CHUNK, OK),
  ...sentApdu("s2", SIGN_SECOND_CHUNK, OK),
  ...sentApdu("s2", SIGN_LAST_CHUNK, REJECTED),
  commandFailure({
    _tag: "EthAppCommandError",
    errorCode: REJECTED,
    message: "Condition of use not satisfied (denied by the user?)",
  }),
  intentCompleted(),
];

export const mobileSolanaSendCommandInApp: LogLine[] = [
  actionInput("[SendCommandInAppDeviceAction]", {
    appName: "Solana",
    command: { name: "getAppConfiguration", args: {} },
    requiredUserInteraction: "none",
  }),
  ...sentApdu("m1", GET_APP_AND_VERSION, SOLANA_RESPONSE),
  commandSuccess({ name: "Solana", version: "1.4.0" }),
  ...sentApdu("m1", GET_APP_CONFIGURATION, "0001029000"),
  commandSuccess({ blindSigningEnabled: false }),
  intentCompleted(),
];

export const androidRnHid: LogLine[] = [
  sendCommand("getAppAndVersion"),
  ...sentApdu("a1", GET_APP_AND_VERSION, ETHEREUM_RESPONSE),
  commandSuccess({ name: "Ethereum", version: "1.13.0" }),
  intentCompleted(),
  actionInput("[SignerEth] [GetAddressDeviceAction]", { checkOnDevice: false }),
  ...sentApdu("a1", "e002000000", "4104aabbccdd9000"),
  commandSuccess({ publicKey: "04aabbccdd" }),
  intentCompleted(),
];

export const legacyHttpProxy: LogLine[] = [
  legacyApdu(`=> ${GET_APP_AND_VERSION}`),
  legacyApdu(`<= ${LITECOIN_RESPONSE}`),
  legacyApdu("=> e040000000"),
  legacyApdu("<= 41aabbccdd9000"),
  legacyApdu(GET_APP_AND_VERSION),
  legacyApdu(LITECOIN_RESPONSE),
];

export const preDataDmkTextOnly: LogLine[] = [
  willSend(GET_APP_AND_VERSION),
  transportSent(GET_APP_AND_VERSION),
  textReceived(ETHEREUM_RESPONSE),
  transportReceived(ETHEREUM_RESPONSE),
  liveDmkLoggerLine(SESSION_TAG, `${LOG_FORMAT_FIXTURE.willSendPrefix}${GET_APP_CONFIGURATION}`),
  liveDmkLoggerLine(
    SESSION_TAG,
    `${LOG_FORMAT_FIXTURE.receivedPrefix}${APP_CONFIGURATION_RESPONSE}`,
  ),
];

export const truncatedStart: LogLine[] = [
  ...sentApdu("t1", SIGN_SECOND_CHUNK, OK),
  ...sentApdu("t1", SIGN_LAST_CHUNK, OK),
  ...sentApdu("t1", "e010000000", "649000"),
  ...sentApdu("t1", GET_APP_AND_VERSION, ETHEREUM_RESPONSE),
  ...sentApdu("t1", GET_APP_CONFIGURATION, APP_CONFIGURATION_RESPONSE),
];

export const transportTimeout: LogLine[] = [
  sendCommand("getAppAndVersion"),
  ...sentApdu("w1", GET_APP_AND_VERSION, ETHEREUM_RESPONSE),
  intentCompleted(),
  willSend(GET_APP_CONFIGURATION),
  commandError({ _tag: "SendApduTimeoutError", message: "Timed out" }),
  willSend("e002000000"),
];

export const swapExchangeLibrary: LogLine[] = [
  ...sentApdu("x1", GET_APP_AND_VERSION, EXCHANGE_RESPONSE),
  ...sentApdu("x1", "e003000000", "aabbccddee9000"),
  ...sentApdu("x1", "e00a000000", OK),
  actionInput("[SignerSolana] [SignTransactionDeviceAction]", { derivationPath: "44'/501'/0'" }),
  ...sentApdu("x2", GET_APP_AND_VERSION, EXCHANGE_RESPONSE),
  ...sentApdu("x2", "e007010000", OK),
  commandSuccess({ signature: "aabb" }),
  intentCompleted(),
  ...sentApdu("x2", "e005000000", "aa9000"),
];

export const mixedTransports: LogLine[] = [
  legacyApdu(`=> ${GET_APP_AND_VERSION}`),
  legacyApdu(`<= ${ETHEREUM_RESPONSE}`),
  ...sentApdu("d1", GET_APP_CONFIGURATION, APP_CONFIGURATION_RESPONSE),
];
