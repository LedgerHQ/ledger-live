/** Synthetic exports: no log here comes from a real user. */
const ETH_ACCOUNT = "js:2:ethereum:0x000000000000000000000000000000000000dEaD:";
const BTC_ACCOUNT = "js:2:bitcoin:xpub-not-a-real-one:native_segwit";

export const desktopLogs = [
  {
    type: "connection",
    timestamp: "2026-01-02T10:00:03.000Z",
    message: "connected",
    data: { modelId: "stax", deviceVersion: "1.5.0", modelIdList: ["stax", "nanoX"] },
  },
  {
    type: "transaction-summary",
    message: "transactionSummary: SEND 1 ETH",
    timestamp: "2026-01-02T10:00:04.000Z",
  },
  {
    type: "transaction-summary",
    message: "✔️ broadcasted",
    timestamp: "2026-01-02T10:00:05.000Z",
    data: { operation: "op-2" },
  },
  {
    type: "DMK [transport]",
    message: "[exchange] => e001000000",
    timestamp: "2026-01-02T10:00:06.000Z",
  },
  { type: "apdu", message: "<= 9000", timestamp: "2026-01-02T10:00:06.500Z" },
  { type: "apdu", message: "<= 9000", timestamp: "2026-01-02T10:00:07.000Z" },
  {
    level: "error",
    type: "network",
    message: "request failed",
    timestamp: "2026-01-02T10:00:08.000Z",
    pname: "electron-renderer",
    error: { name: "NetworkDown", message: "offline" },
  },
  {
    level: "info",
    message: "exportLogsMeta",
    timestamp: "2026-01-02T10:00:09.000Z",
    pname: "electron-renderer",
    userAgent: "LedgerLive/desktop-test",
    env: { EXPERIMENTAL_EXPLORERS: true, EXPERIMENTAL_USB: false, EXPORT_MAX_LOGS: 5000 },
    accountsIds: [ETH_ACCOUNT, BTC_ACCOUNT, "not-an-account"],
  },
];

export const mobileLogs = [
  {
    id: "3",
    type: "bridge",
    message: `schedule ${ETH_ACCOUNT}, ${BTC_ACCOUNT}`,
    date: "2026-01-02T10:00:03.000Z",
  },
  {
    id: "2",
    type: "list-apps",
    message: "list apps done",
    date: "2026-01-02T10:00:02.000Z",
    data: {
      result: {
        deviceModelId: "nanoX",
        firmware: { version: "2.2.3" },
        installed: [
          { name: "Bitcoin", version: "2.1.0", updated: true, availableVersion: "2.1.0" },
          { name: "Ethereum", version: "1.0.0", updated: false, availableVersion: "1.2.0" },
        ],
      },
    },
  },
];

export const desktopExport = JSON.stringify(desktopLogs, null, 2);
export const mobileExport = JSON.stringify(mobileLogs, null, 2);
