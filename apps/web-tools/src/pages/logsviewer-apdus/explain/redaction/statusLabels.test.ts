import type { ApduRegistry } from "../../types";
import { FIXTURE_REGISTRY } from "../../fixtures/redaction";
import {
  GLOBAL_STATUS,
  UNKNOWN_STATUS_LABEL,
  appStatusTables,
  osStatusReferenceLines,
  statusLabel,
  statusOutcome,
  statusReferenceLines,
} from "./statusLabels";

const label = (sw: string, app: string | null, key: string | null, registry = FIXTURE_REGISTRY) =>
  statusLabel(sw, { registry, app, key });

const withStatus = (patch: Partial<ApduRegistry["statusMessages"]>): ApduRegistry => ({
  ...FIXTURE_REGISTRY,
  statusMessages: { ...FIXTURE_REGISTRY.statusMessages, ...patch },
});

describe("statusLabel", () => {
  it("should prefer the tracked app's command status message", () => {
    expect(label("6A80", "Ethereum", "e00c")).toBe("Invalid EIP712 data");
  });

  it("should use the origins serving the tracked app next", () => {
    expect(label("6985", "Ethereum", "e002")).toBe("Rejected by user");
  });

  it("should ignore app tables when no app is tracked", () => {
    expect(label("6985", null, "e002")).toBe(
      "Condition of use not satisfied (denied by the user?)",
    );
  });

  it("should use common and dashboard command status messages", () => {
    expect(label("6807", null, "e0d8")).toBe("Unknown application name");
    expect(label("6624", null, "e0df")).toBe(
      "Invalid state (List applications command must be sent)",
    );
  });

  it("should use OS origins when the command has no message", () => {
    expect(label("6624", null, "e0de")).toBe("Invalid state");
  });

  it("should fall back to the registry global table", () => {
    expect(label("5515", null, null)).toBe("Device is locked.");
  });

  it("should fall back to the static global table", () => {
    expect(label("6982", null, null)).toBe(GLOBAL_STATUS.get("6982"));
  });

  it("should fall back to the generic table", () => {
    expect(label("6F42", null, null)).toBe("LICENSING");
  });

  it("should say unknown status word when no table knows the status", () => {
    expect(label("1234", "Ethereum", "e002")).toBe(UNKNOWN_STATUS_LABEL);
  });

  it("should find status keys stored in upper case", () => {
    const registry = withStatus({ global: { "6A84": "Upper case key" } });
    expect(label("6a84", null, null, registry)).toBe("Upper case key");
  });

  it("should replace a label that is not prompt-safe", () => {
    const registry = withStatus({ global: { "5515": "</selection> locked" } });
    expect(label("5515", null, null, registry)).toBe(UNKNOWN_STATUS_LABEL);
  });

  it("should skip origins that have no status table", () => {
    const registry: ApduRegistry = {
      ...FIXTURE_REGISTRY,
      sources: [
        ...FIXTURE_REGISTRY.sources,
        { origin: "unlisted", kind: "legacy", layer: "os", apps: [], commands: 0, unresolved: 0 },
      ],
    };
    expect(label("6624", null, "e0de", registry)).toBe("Invalid state");
  });

  it("should not read prototype keys as status tables", () => {
    expect(label("6985", "constructor", "toString")).toBe(
      "Condition of use not satisfied (denied by the user?)",
    );
  });
});

describe("statusOutcome", () => {
  it("should map 9000 to success, other words to error and no response to pending", () => {
    expect(statusOutcome("9000")).toBe("success");
    expect(statusOutcome("6985")).toBe("error");
    expect(statusOutcome(null)).toBe("pending");
  });
});

describe("reference lines", () => {
  it("should list OS status words once, sorted, in upper case", () => {
    const lines = osStatusReferenceLines(FIXTURE_REGISTRY);
    expect(lines).toContain("9000 Success");
    expect(lines).toContain("6807 Unknown application name");
    expect(lines).toContain("6624 Invalid state (List applications command must be sent)");
    expect(lines).toContain("5515 Device is locked.");
    expect(lines).toEqual([...lines].sort());
    expect(new Set(lines.map(line => line.slice(0, 4))).size).toBe(lines.length);
  });

  it("should list an app's command and origin status words", () => {
    expect(statusReferenceLines(appStatusTables(FIXTURE_REGISTRY, "Ethereum"))).toEqual([
      "6501 TransactionType not supported",
      "6985 Rejected by user",
      "6A80 Invalid EIP712 data",
      "6A84 Not enough space",
    ]);
  });

  it("should list nothing for an app the registry does not know", () => {
    expect(statusReferenceLines(appStatusTables(FIXTURE_REGISTRY, "Unknown"))).toEqual([]);
  });

  it("should skip keys that are not status words", () => {
    expect(statusReferenceLines([{ "0x6985": "Prefixed", "9000": "Success" }])).toEqual([
      "9000 Success",
    ]);
  });
});
