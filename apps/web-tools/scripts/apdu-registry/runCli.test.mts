import { DMK, WEB_TOOLS, baseWorkspace, storeDir } from "./fixtures/builders.mts";
import { createMemoryIo } from "./fixtures/memoryIo.mts";
import { formatFinding, runCli } from "./runCli.mts";

function output() {
  return { log: jest.fn<void, [string]>(), error: jest.fn<void, [string]>() };
}

describe("runCli", () => {
  it("should print the report, write the registry and exit 0 on a healthy workspace", () => {
    const out = output();
    expect(runCli([], {}, WEB_TOOLS, createMemoryIo(baseWorkspace()), out)).toBe(0);
    expect(out.log).toHaveBeenCalledWith(`${DMK}@1.0.0 · 2 commands · os · 0 unresolved`);
    expect(out.log).toHaveBeenLastCalledWith(
      "wrote src/pages/logsviewer-apdus/apduRegistry.gen.ts",
    );
    expect(out.error).not.toHaveBeenCalled();
  });

  it("should list warnings only with --verbose", () => {
    const quiet = output();
    runCli([], {}, WEB_TOOLS, createMemoryIo(baseWorkspace()), quiet);
    expect(quiet.log.mock.calls.some(([line]) => line.startsWith("[warning]"))).toBe(false);
    const verbose = output();
    runCli(["--verbose"], {}, WEB_TOOLS, createMemoryIo(baseWorkspace()), verbose);
    expect(verbose.log).toHaveBeenCalledWith(
      expect.stringMatching(/^\[warning\] stale-hw-mapping /),
    );
  });

  it("should not write with --check", () => {
    const out = output();
    const io = createMemoryIo(baseWorkspace());
    expect(runCli(["--check"], {}, WEB_TOOLS, io, out)).toBe(0);
    expect(io.writes).toEqual([]);
    expect(out.log).toHaveBeenLastCalledWith(
      "src/pages/logsviewer-apdus/apduRegistry.gen.ts not written",
    );
  });

  it("should print errors and exit 1 when a guardrail fails", () => {
    const workspace = baseWorkspace();
    delete workspace.files[`${storeDir(DMK, "1.0.0")}/lib/esm/src/api/utils/AppName.js.map`];
    const out = output();
    expect(runCli([], {}, WEB_TOOLS, createMemoryIo(workspace), out)).toBe(1);
    expect(out.error).toHaveBeenCalledWith(
      `[error] dashboard-names-missing ${DMK}:0 isDashboardName gave no dashboard name`,
    );
  });
});

describe("formatFinding", () => {
  it("should locate a finding by file and line, or by origin when it has no file", () => {
    const base = {
      level: "warning" as const,
      code: "unresolved-site" as const,
      origin: "hw-app-x",
      line: 4,
      message: "m",
    };
    expect(formatFinding({ ...base, file: "libs/x.ts" })).toBe(
      "[warning] unresolved-site libs/x.ts:4 m",
    );
    expect(formatFinding({ ...base, file: "" })).toBe("[warning] unresolved-site hw-app-x m");
  });
});
