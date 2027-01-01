import { startRunningApp, type RunningApp } from "../mocks/runningApp.ts";
import { parseCommand } from "./parseCommand.ts";
import type { Options } from "./types.ts";

const FLAG = "deviceOnboarding";
const OTHER_FLAG = "lwmPayTab";

describe("parseCommand", () => {
  let running: RunningApp;

  const run = (line: string, options: Options = {}) =>
    parseCommand(line.split(" "), options)?.(running.app);

  beforeEach(async () => {
    running = await startRunningApp();
  });

  afterEach(() => running.stop());

  it("GIVEN one flag, WHEN it is enabled, THEN it should print its whole value", async () => {
    // GIVEN / WHEN
    const output = await run(`flags enable ${FLAG}`);

    // THEN
    expect(JSON.parse(output ?? "")).toMatchObject({
      id: FLAG,
      overridden: true,
      value: { enabled: true },
    });
  });

  it("GIVEN two flags, WHEN they are disabled, THEN it should print one line for each", async () => {
    // GIVEN / WHEN
    const output = await run(`flags disable ${FLAG} ${OTHER_FLAG}`);

    // THEN
    expect(output).toBe(`off  ${FLAG}  (overridden)\noff  ${OTHER_FLAG}  (overridden)`);
  });

  it("GIVEN a JSON value, WHEN a flag is set, THEN flags get should print that value", async () => {
    // GIVEN
    const value = { enabled: true, params: { variant: "B" } };

    // WHEN
    await run(`flags set ${FLAG} ${JSON.stringify(value)}`);

    // THEN
    expect(JSON.parse((await run(`flags get ${FLAG}`)) ?? "")).toMatchObject({ value });
  });

  it("GIVEN one overridden flag, WHEN the overridden flags are listed, THEN it should print only that flag", async () => {
    // GIVEN
    await run(`flags enable ${FLAG}`);

    // WHEN
    const overridden = await run("flags list", { overridden: true });
    const every = await run("flags list");

    // THEN
    expect(overridden).toBe(`on   ${FLAG}  (overridden)`);
    expect(every?.split("\n").length).toBeGreaterThan(1);
  });

  it.each([
    { line: `flags reset ${FLAG}`, options: {} },
    { line: "flags reset", options: { all: true } },
  ])(
    "GIVEN an overridden flag, WHEN $line runs with $options, THEN no override should be left",
    async ({ line, options }) => {
      // GIVEN
      await run(`flags enable ${FLAG}`);

      // WHEN
      await run(line, options);

      // THEN
      expect(await run("flags list", { overridden: true })).toBe("No flag.");
    },
  );

  it.each([
    { setting: "theme", value: "light" },
    { setting: "language", value: "fr" },
  ])(
    "GIVEN a $setting, WHEN it is set to $value, THEN it should print that value when it is read",
    async ({ setting, value }) => {
      // GIVEN / WHEN
      await run(`${setting} ${value}`);

      // THEN
      expect(await run(setting)).toBe(value);
    },
  );

  it.each([
    { line: "unknown" },
    { line: "flags" },
    { line: `flags unknown ${FLAG}` },
    { line: "flags enable" },
    { line: `enable ${FLAG}` },
    { line: "theme light dark" },
    { line: `flags set ${FLAG}` },
    { line: `flags set ${FLAG} {} {}` },
    { line: `flags reset ${FLAG}`, options: { all: true } },
  ])("GIVEN $line with $options, WHEN it is parsed, THEN it should be no command", input => {
    // GIVEN / WHEN / THEN
    expect(parseCommand(input.line.split(" "), input.options ?? {})).toBeUndefined();
  });
});
