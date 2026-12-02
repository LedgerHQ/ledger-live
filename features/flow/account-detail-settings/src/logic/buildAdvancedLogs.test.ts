import { buildAdvancedLogs } from "./buildAdvancedLogs";

const logs = {
  purpose: "account",
  version: "2",
  type: "utxo",
  network: "bitcoin",
  key: "xpub6B…WNzh",
  path: "m/84h/0h/0h",
};

describe("buildAdvancedLogs", () => {
  it("gives the logs it is handed, in their order", () => {
    const json = buildAdvancedLogs(logs);

    expect(JSON.parse(json)).toEqual(logs);
    expect(Object.keys(JSON.parse(json))).toEqual(Object.keys(logs));
  });

  it("pretty prints the logs with two spaces", () => {
    expect(buildAdvancedLogs(logs).split("\n")[1]).toBe(`  "purpose": "account",`);
  });

  it("leaves out a field the logs hold as undefined", () => {
    expect(JSON.parse(buildAdvancedLogs({ ...logs, key: undefined }))).not.toHaveProperty("key");
  });

  it("gives an empty object for no logs", () => {
    expect(buildAdvancedLogs({})).toBe("{}");
  });
});
