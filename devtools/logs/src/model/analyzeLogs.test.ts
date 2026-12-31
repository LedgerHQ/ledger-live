import { desktopLogs, mobileLogs } from "../test/exports";
import { analyzeLogs } from "./analyzeLogs";
import { toLogEntry, type LogRecord } from "./logEntry";

describe("analyzeLogs", () => {
  it("reads a desktop export", () => {
    const analysis = analyzeLogs(desktopLogs.map((log, index) => toLogEntry(log, index)));

    expect(analysis.userAgent).toBe("LedgerLive/desktop-test");
    expect(analysis.accountIds).toHaveLength(3);
    expect(analysis.device).toEqual({
      model: "stax",
      version: "1.5.0",
      knownModels: ["stax", "nanoX"],
    });
    expect(analysis.experimentalEnvs).toEqual([{ key: "EXPERIMENTAL_EXPLORERS", value: "true" }]);
    expect(analysis.apdus).toEqual(["=> e001000000", "<= 9000"]);
    expect(analysis.transactions.map(({ message }) => message)).toEqual([
      "transactionSummary: SEND 1 ETH",
      "✔️ broadcasted",
    ]);
    expect(analysis.errors.map(({ message }) => message)).toEqual(["request failed"]);
  });

  it("reads the same from logs that start with the newest", () => {
    const oldestFirst = analyzeLogs(desktopLogs.map((log, index) => toLogEntry(log, index)));
    const newestFirst = analyzeLogs(
      [...desktopLogs].reverse().map((log, index) => toLogEntry(log, index)),
    );

    expect(newestFirst.apdus).toEqual(oldestFirst.apdus);
    expect(newestFirst.transactions.map(({ message }) => message)).toEqual(
      oldestFirst.transactions.map(({ message }) => message),
    );
  });

  it.each([
    ["oldest", (logs: LogRecord[]) => logs],
    ["newest", (logs: LogRecord[]) => [...logs].reverse()],
  ])("reads the last connected device from logs that start with the %s", (_order, order) => {
    const connect = (modelId: string, second: number) => ({
      timestamp: `2026-01-02T10:00:0${second}.000Z`,
      data: { modelId, deviceVersion: "1.0.0", modelIdList: [] },
    });
    const logs = order([connect("nanoX", 1), connect("stax", 2)]);
    expect(analyzeLogs(logs.map((log, index) => toLogEntry(log, index))).device?.model).toBe(
      "stax",
    );
  });

  it.each([
    ["oldest", (logs: LogRecord[]) => logs],
    ["newest", (logs: LogRecord[]) => [...logs].reverse()],
  ])("orders desktop logs of one date that start with the %s", (_order, order) => {
    const logs = ["=> request", "<= response"].map((message, logIndex) => ({
      type: "apdu",
      timestamp: "2026-01-02T10:00:00.000Z",
      message,
      logIndex,
    }));
    const { apdus } = analyzeLogs(order(logs).map((log, index) => toLogEntry(log, index)));
    expect(apdus).toEqual(["=> request", "<= response"]);
  });

  it.each([
    ["a file with export metadata", [{ message: "exportLogsMeta", userAgent: "test" }]],
    ["logs without any", []],
  ])("reads the last device, connected or listing its apps, from %s", (_what, meta) => {
    const connection = {
      data: {
        modelId: "stax",
        deviceVersion: "1.5.0",
        modelIdList: ["stax", "nanoX"],
        deviceModelId: "the device an event is about",
      },
    };
    const listing = {
      data: { result: { deviceModelId: "nanoX", firmware: { version: "2.2.3" } } },
    };
    const deviceOf = (newestFirst: LogRecord[]) =>
      analyzeLogs([...meta, ...newestFirst].map((log, index) => toLogEntry(log, index))).device;
    const knownModels = ["stax", "nanoX"];

    expect(deviceOf([listing, connection])).toEqual({
      model: "nanoX",
      version: "2.2.3",
      knownModels,
    });
    expect(deviceOf([connection, listing])).toEqual({
      model: "stax",
      version: "1.5.0",
      knownModels,
    });
  });

  it("lists the accounts of every sync, and those synced since the export metadata", () => {
    const sync = (...ids: string[]) => ({ type: "bridge", message: `schedule ${ids.join(", ")}` });
    const meta = { message: "exportLogsMeta", userAgent: "test", accountsIds: ["js:2:a:1:"] };
    const idsOf = (newestFirst: LogRecord[]) =>
      analyzeLogs(newestFirst.map((log, index) => toLogEntry(log, index))).accountIds;

    expect(idsOf([sync("js:2:a:2:"), sync("js:2:a:1:", "js:2:a:2:", "js:2:a:3:")])).toEqual([
      "js:2:a:2:",
      "js:2:a:1:",
      "js:2:a:3:",
    ]);
    expect(idsOf([sync("js:2:a:2:"), meta, sync("js:2:removed:")])).toEqual([
      "js:2:a:1:",
      "js:2:a:2:",
    ]);
  });

  it("lists an account once", () => {
    const schedule = { type: "bridge", message: "schedule js:2:a:b:, js:2:a:b:" };
    expect(analyzeLogs([toLogEntry(schedule, 0)]).accountIds).toEqual(["js:2:a:b:"]);
  });

  it("lists an installed app once", () => {
    const installed = [
      { name: "Bitcoin", version: "1.0.0" },
      { name: "Bitcoin", version: "2.0.0" },
    ];
    const { installedApps } = analyzeLogs([toLogEntry({ data: { result: { installed } } }, 0)]);
    expect(installedApps.map(({ version }) => version)).toEqual(["2.0.0"]);
  });

  it("reads a mobile export", () => {
    const analysis = analyzeLogs(mobileLogs.map((log, index) => toLogEntry(log, index)));

    expect(analysis.userAgent).toBe("");
    expect(analysis.accountIds).toEqual([
      "js:2:ethereum:0x000000000000000000000000000000000000dEaD:",
      "js:2:bitcoin:xpub-not-a-real-one:native_segwit",
    ]);
    expect(analysis.device).toMatchObject({ model: "nanoX", version: "2.2.3" });
    expect(analysis.installedApps).toEqual([
      { name: "Bitcoin", version: "2.1.0", isUpToDate: true, availableVersion: "2.1.0" },
      { name: "Ethereum", version: "1.0.0", isUpToDate: false, availableVersion: "1.2.0" },
    ]);
  });

  it("finds nothing in unrelated or malformed logs", () => {
    const analysis = analyzeLogs(
      [{ message: "exportLogsMeta", userAgent: 3, env: "x", accountsIds: "y" }, { data: null }].map(
        toLogEntry,
      ),
    );
    expect(analysis).toEqual({
      accountIds: [],
      userAgent: "",
      device: undefined,
      installedApps: [],
      experimentalEnvs: [],
      apdus: [],
      transactions: [],
      errors: [],
    });
  });
});
