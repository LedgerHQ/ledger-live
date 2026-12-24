import { desktopExport, desktopLogs } from "../test/exports";
import { parseLogs } from "./parseLogs";

const log = { type: "a", message: "one" };

describe("parseLogs", () => {
  it("reads a JSON array", () => {
    const entries = parseLogs(desktopExport);
    expect(entries).toHaveLength(desktopLogs.length);
    expect(entries[6]).toMatchObject({
      index: 6,
      type: "network",
      process: "electron-renderer",
      time: "2026-01-02T10:00:08.000Z",
      message: "request failed",
    });
  });

  it("reads the array an object wraps", () => {
    expect(parseLogs(JSON.stringify({ version: 1, logs: [log] }))).toHaveLength(1);
  });

  it("reads one log per line and skips broken lines", () => {
    const text = `${JSON.stringify(log)}\r\nbroken {\n\n${JSON.stringify(log)}\n`;
    expect(parseLogs(text).map(({ index }) => index)).toEqual([0, 1]);
  });

  it("ignores what is not a log", () => {
    expect(parseLogs(JSON.stringify([log, null, "text", [log]]))).toHaveLength(1);
  });

  it("accepts an empty export", () => {
    expect(parseLogs("[]")).toEqual([]);
  });

  it.each([
    ["plain text", "hello", "not valid JSON nor newline-delimited JSON"],
    ["an empty file", "", "not valid JSON nor newline-delimited JSON"],
    ["an object without logs", '{"a":1}', "expected a JSON array of log entries"],
  ])("refuses %s", (_case, text, message) => {
    expect(() => parseLogs(text)).toThrow(message);
  });
});
