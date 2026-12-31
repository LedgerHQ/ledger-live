import { filterLogs, searchLogs } from "./filterLogs";
import { toLogEntry } from "./logEntry";

const entries = [
  { type: "Network", message: "GET /accounts", pname: "renderer" },
  { type: "apdu", message: "=> e001", pname: "main" },
  { type: "network", message: "POST /send", pname: "renderer" },
].map((log, index) => toLogEntry(log, index));

const messages = (found: typeof entries) => found.map(({ message }) => message);

describe("filterLogs", () => {
  it("keeps everything without a filter", () => {
    expect(filterLogs(entries, { type: "" })).toEqual(entries);
  });

  it("ignores case and needs every column to match", () => {
    expect(messages(filterLogs(entries, { type: "NETWORK" }))).toHaveLength(2);
    expect(messages(filterLogs(entries, { type: "network", message: "post" }))).toEqual([
      "POST /send",
    ]);
    expect(messages(filterLogs(entries, { index: "1" }))).toEqual(["=> e001"]);
  });
});

describe("searchLogs", () => {
  it("looks in the type and the message", () => {
    expect(messages(searchLogs(entries, "APDU"))).toEqual(["=> e001"]);
    expect(messages(searchLogs(entries, "/accounts"))).toEqual(["GET /accounts"]);
  });
});
