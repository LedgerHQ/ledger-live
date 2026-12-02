import { act, renderHook } from "@testing-library/react";
import {
  asDesktopExport,
  legacyApdu,
  sendCommand,
  sentApdu,
  type LogLine,
} from "./fixtures/logBuilders";
import { DECODE_DEPS_FIXTURE, REGISTRY_FIXTURE } from "./fixtures/registryFixture";
import {
  desktopEthereumSignRejected,
  transportTimeout,
  truncatedStart,
} from "./fixtures/scenarios";
import type { ApduSourceLog, ApduRegistry, DecodeDeps } from "./types";
import { useApdusTabViewModel, type ApdusTabProps } from "./useApdusTabViewModel";

const TEXT_PREFIX = "data:text/plain;charset=utf-8,";

function propsFor(logs: ReadonlyArray<ApduSourceLog>): ApdusTabProps {
  return { logs, rawText: "=> b001000000", rawHref: "data:raw", inspectorTheme: "chromeDark" };
}

function renderViewModel(lines: readonly LogLine[], deps: DecodeDeps = DECODE_DEPS_FIXTURE) {
  const props = propsFor(asDesktopExport(lines));
  return renderHook(() => useApdusTabViewModel(props, deps));
}

describe("useApdusTabViewModel", () => {
  it("should start in translated mode with the raw inputs passed through", () => {
    const { result } = renderViewModel(desktopEthereumSignRejected);
    expect(result.current).toMatchObject({
      mode: "translated",
      rawText: "=> b001000000",
      rawHref: "data:raw",
      inspectorTheme: "chromeDark",
      registry: REGISTRY_FIXTURE,
      summary: "8 exchanges · 5 groups",
      notices: [],
    });
  });

  it("should switch to raw mode when the raw value is chosen", () => {
    const { result } = renderViewModel(desktopEthereumSignRejected);
    act(() => result.current.onModeChange("raw"));
    expect(result.current.mode).toBe("raw");
    act(() => result.current.onModeChange("translated"));
    expect(result.current.mode).toBe("translated");
  });

  it("should ignore an unknown mode value", () => {
    const { result } = renderViewModel(desktopEthereumSignRejected);
    act(() => result.current.onModeChange("table"));
    expect(result.current.mode).toBe("translated");
  });

  it("should build one row per group with a label, a tone and a title without the app", () => {
    const { result } = renderViewModel(desktopEthereumSignRejected);
    expect(
      result.current.rows.map(({ time, appLabel, tone, title, sentence }) => ({
        time,
        appLabel,
        tone,
        title,
        sentence,
      })),
    ).toEqual([
      {
        time: "09:30:00.010",
        appLabel: "OS",
        tone: "success",
        title: "getAppAndVersion ×2 → OK (BOLOS 1.1.0)",
        sentence: "OS · getAppAndVersion ×2 → OK (BOLOS 1.1.0)",
      },
      {
        time: "09:30:00.100",
        appLabel: "OS",
        tone: "success",
        title: "openApp(Ethereum) → OK",
        sentence: "OS · openApp(Ethereum) → OK",
      },
      {
        time: "09:30:00.120",
        appLabel: "OS",
        tone: "success",
        title: "getAppAndVersion → OK (Ethereum 1.13.0)",
        sentence: "OS · getAppAndVersion → OK (Ethereum 1.13.0)",
      },
      {
        time: "09:30:00.140",
        appLabel: "Ethereum",
        tone: "success",
        title: "getAppConfiguration → OK",
        sentence: "Ethereum · getAppConfiguration → OK",
      },
      {
        time: "09:30:00.160",
        appLabel: "Ethereum",
        tone: "error",
        title: "signTransaction (3 chunks) → Rejected on device (6985)",
        sentence: "Ethereum · signTransaction (3 chunks) → Rejected on device (6985)",
      },
    ]);
  });

  it("should give a warning tone when the outcome is a missing response", () => {
    expect(renderViewModel(transportTimeout).result.current.rows[1]).toMatchObject({
      tone: "warning",
    });
  });

  it("should give each row a plain-language verdict", () => {
    const [first, , , , signature] = renderViewModel(desktopEthereumSignRejected).result.current
      .rows;
    expect(first).toMatchObject({
      action: "Get app and version",
      verdict: "The device accepted the command.",
    });
    expect(signature).toMatchObject({
      action: "Sign transaction",
      verdict: "The user refused it on the device.",
    });
    expect(signature.details[2].statusWord).toBe("6985");
    expect(signature.details[2].statusDetails).toEqual([
      {
        message: "Condition of use not satisfied (denied by the user?)",
        sources: ["EthAppCommandError", "hw-transport"],
      },
    ]);
  });

  it("should say a command is unknown when no name was found", () => {
    const rows = renderViewModel(truncatedStart).result.current.rows;
    expect(rows[1].action).toMatch(/^Unknown command \(CLA [0-9a-f]{2} INS [0-9a-f]{2}\)$/);
  });

  it("should list the entry numbers of a row, or one entry when there is only one", () => {
    const { result } = renderViewModel(desktopEthereumSignRejected);
    expect(result.current.rows.map(row => row.meta[0])).toEqual([
      "Entries #14–#22",
      "Entries #12–#13",
      "Entries #10–#11",
      "Entries #8–#9",
      "Entries #2–#7",
    ]);
    const oneEntry = propsFor([{ index: 7, type: "apdu", message: "<= 9000" }]);
    const single = renderHook(() => useApdusTabViewModel(oneEntry, DECODE_DEPS_FIXTURE));
    expect(single.result.current.rows[0].meta).toEqual(["Entry #7"]);
    expect(single.result.current.rows[0].details[0].location).toBe("Entry #7");
  });

  it("should list the file lines of a row, or one line when there is only one", () => {
    const logs = asDesktopExport(desktopEthereumSignRejected);
    const lineRanges = logs.map((_, index) => ({ from: 10 + index * 3, to: 12 + index * 3 }));
    const { result } = renderHook(() =>
      useApdusTabViewModel({ ...propsFor(logs), lineRanges }, DECODE_DEPS_FIXTURE),
    );
    expect(result.current.rows.map(row => row.meta[1])).toEqual([
      "Lines 52–78",
      "Lines 46–51",
      "Lines 40–45",
      "Lines 34–39",
      "Lines 16–33",
    ]);
    expect(result.current.rows[0].details.map(detail => detail.location)).toEqual([
      "Entries #22, #19 · Lines 67–78",
      "Entries #15, #14 · Lines 52–57",
    ]);
    const oneLine = {
      ...propsFor([{ index: 0, type: "apdu", message: "<= 9000" }]),
      lineRanges: [{ from: 5, to: 5 }],
    };
    const single = renderHook(() => useApdusTabViewModel(oneLine, DECODE_DEPS_FIXTURE));
    expect(single.result.current.rows[0].meta).toEqual(["Entry #0", "Line 5"]);
  });

  it("should omit the lines when no range matches the entries", () => {
    const props = {
      ...propsFor([{ index: 3, type: "apdu", message: "<= 9000" }]),
      lineRanges: [{ from: 1, to: 1 }],
    };
    const { result } = renderHook(() => useApdusTabViewModel(props, DECODE_DEPS_FIXTURE));
    expect(result.current.rows[0].meta).toEqual(["Entry #3"]);
  });

  it("should show the open app version only for exchanges that ran in an app", () => {
    const { result } = renderViewModel(desktopEthereumSignRejected);
    expect(
      result.current.rows.map(row => row.meta.filter(item => item.startsWith("App "))),
    ).toEqual([[], [], [], ["App Ethereum 1.13.0"], ["App Ethereum 1.13.0"]]);
  });

  it("should show the OS version seen in the logs, falling back to the device version", () => {
    const logs = asDesktopExport(desktopEthereumSignRejected);
    const withDevice = renderHook(() =>
      useApdusTabViewModel({ ...propsFor(logs), deviceVersion: "1.0.9" }, DECODE_DEPS_FIXTURE),
    );
    expect(withDevice.result.current.rows.map(row => row.meta.at(-1))).toEqual([
      "OS 1.0.9",
      "OS 1.1.0",
      "OS 1.1.0",
      "OS 1.1.0",
      "OS 1.1.0",
    ]);
    const without = renderViewModel(desktopEthereumSignRejected);
    expect(without.result.current.rows[0].meta).toEqual(["Entries #14–#22"]);
  });

  it("should summarise the device model and version at the top", () => {
    const logs = asDesktopExport(desktopEthereumSignRejected);
    const summaryOf = (extra: Partial<ApdusTabProps>) =>
      renderHook(() => useApdusTabViewModel({ ...propsFor(logs), ...extra }, DECODE_DEPS_FIXTURE))
        .result.current.deviceSummary;
    expect(summaryOf({ deviceModelId: "stax", deviceVersion: "1.8.0" })).toBe(
      "Device: stax · 1.8.0",
    );
    expect(summaryOf({ deviceModelId: "stax", deviceVersion: null })).toBe("Device: stax");
    expect(summaryOf({ deviceVersion: "1.8.0" })).toBe("Device: 1.8.0");
    expect(summaryOf({ deviceModelId: null })).toBeUndefined();
  });

  it("should describe every exchange of a row in its details", () => {
    const { result } = renderViewModel(desktopEthereumSignRejected);
    const [pinger] = result.current.rows;
    const signature = result.current.rows[4];
    expect(pinger.details[0]).toEqual({
      id: "x1",
      request: "b001000000",
      response: expect.stringMatching(/9000$/),
      statusWord: "9000",
      originLabel: "DMK log",
      candidates: [],
      logHint: undefined,
      statusDetails: [],
      kitResult: { status: "SUCCESS", data: { name: "BOLOS", version: "1.1.0" } },
      chunkLabel: undefined,
      location: "Entries #22, #19",
    });
    expect(signature.details.map(detail => [detail.chunkLabel, detail.originLabel])).toEqual([
      ["Chunk 1/3", "Source code (installed kits / hw-app sources)"],
      ["Chunk 2/3", "Source code (installed kits / hw-app sources)"],
      ["Chunk 3/3", "Source code (installed kits / hw-app sources)"],
    ]);
    expect(signature.details[2].kitResult).toMatchObject({ status: "ERROR", errorCode: "6985" });
  });

  it("should label guesses, generic names and log-only names", () => {
    const truncated = renderViewModel(truncatedStart).result.current.rows;
    expect(truncated[0].details[0].originLabel).toBe("Best guess (app unknown)");
    expect(truncated[1].details[0]).toMatchObject({
      originLabel: "Unknown",
      candidates: ["OS: getBatteryStatus", "Ethereum: setWithdrawalIndex"],
    });
    const logOnly = renderViewModel([
      ...sentApdu("s1", "b001000000", "0108457468657265756d06312e31332e3001029000"),
      sendCommand("provideFoo"),
      ...sentApdu("s1", "e0ff000000", "9000"),
    ]).result.current.rows;
    expect(logOnly[1].details[0].originLabel).toBe("DMK log (no registry entry)");
  });

  it("should leave the time empty when the exchange has none", () => {
    const props = propsFor([
      { index: 0, type: "apdu", message: "<= 9000" },
      { index: 1, type: "apdu", message: "=> e0ff000000" },
    ]);
    const { result } = renderHook(() => useApdusTabViewModel(props, DECODE_DEPS_FIXTURE));
    expect(result.current.rows[0].time).toBeUndefined();
  });

  it("should expand and collapse a row when it is toggled", () => {
    const { result } = renderViewModel(desktopEthereumSignRejected);
    const { id } = result.current.rows[4];
    act(() => result.current.onToggleRow(id));
    expect(result.current.rows[4].expanded).toBe(true);
    expect(result.current.rows[3].expanded).toBe(false);
    act(() => result.current.onToggleRow(id));
    expect(result.current.rows[4].expanded).toBe(false);
  });

  it("should pass the decode notices through", () => {
    expect(renderViewModel(transportTimeout).result.current.notices).toEqual([
      "2 requests got no response",
    ]);
  });

  it("should summarise the registry sources and diagnostics", () => {
    const { result } = renderViewModel(desktopEthereumSignRejected);
    expect(result.current.sourcesSummary).toBe("Names from 5 device kits and 5 legacy sources");
    expect(result.current.sources.slice(0, 1)).toEqual([
      "@ledgerhq/device-management-kit 1.13.0 · 5 commands",
    ]);
    expect(result.current.sources).toContain("hw-app-btc · 1 command");
    expect(result.current.unresolved).toEqual([
      "[unresolved-site] hw-app-eth src/Eth.ts:42 — INS comes from a runtime value",
      '[kit-not-installed] @ledgerhq/device-signer-kit-aleo — add "@ledgerhq/device-signer-kit-aleo": "catalog:" to devDependencies',
    ]);
    expect(result.current.unresolvedSummary).toBe("2 generator warnings");
  });

  it("should percent-encode the translated text and the .apdus file in data URLs", () => {
    const { result } = renderViewModel(desktopEthereumSignRejected);
    const { translatedHref, apdusFileHref } = result.current;
    expect(translatedHref.startsWith(TEXT_PREFIX)).toBe(true);
    expect(translatedHref).not.toContain("·");
    expect(decodeURIComponent(translatedHref.slice(TEXT_PREFIX.length)).split("\n")).toContain(
      "09:30:00.200  Ethereum · signTransaction (chunk 3/3) → Rejected on device (6985)",
    );
    expect(
      decodeURIComponent(apdusFileHref.slice(TEXT_PREFIX.length)).split("\n").slice(0, 2),
    ).toEqual(["=> b001000000", expect.stringMatching(/^<= 0105424f4c4f53/)]);
  });

  it("should expose the decoded groups for other features", () => {
    const { result } = renderViewModel(desktopEthereumSignRejected);
    expect(result.current.groups.map(group => group.kind)).toEqual([
      "repeat",
      "single",
      "single",
      "single",
      "chunks",
    ]);
  });

  it("should select, unselect and clear groups when asked", () => {
    const { result } = renderViewModel(desktopEthereumSignRejected);
    const [first, second] = result.current.groups;
    act(() => result.current.onToggleSelected(first.id));
    act(() => result.current.onToggleSelected(second.id));
    expect([...result.current.selectedGroupIds]).toEqual([first.id, second.id]);
    expect(result.current.selectedGroups).toEqual([first, second]);
    act(() => result.current.onToggleSelected(first.id));
    expect(result.current.selectedGroups).toEqual([second]);
    act(() => result.current.onClearSelection());
    expect(result.current.selectedGroupIds.size).toBe(0);
  });

  it("should select every group at once and stop offering it when all are selected", () => {
    const { result } = renderViewModel(desktopEthereumSignRejected);
    expect(result.current.canSelectAll).toBe(true);
    act(() => result.current.onToggleSelected(result.current.groups[0].id));
    expect(result.current.canSelectAll).toBe(true);
    act(() => result.current.onSelectAll());
    expect(result.current.selectedGroups).toEqual(result.current.groups);
    expect(result.current.canSelectAll).toBe(false);
    act(() => result.current.onClearSelection());
    expect(result.current.canSelectAll).toBe(true);
  });

  it("should not offer to select all when there is no group", () => {
    const { result } = renderViewModel([]);
    expect(result.current.canSelectAll).toBe(false);
  });

  it("should use the registry footer of the given dependencies", () => {
    const registry: ApduRegistry = { ...REGISTRY_FIXTURE, sources: [], diagnostics: [] };
    const { result } = renderViewModel([legacyApdu("<= 9000")], {
      ...DECODE_DEPS_FIXTURE,
      registry,
    });
    expect(result.current).toMatchObject({
      sourcesSummary: "Names from 0 device kits and 0 legacy sources",
      sources: [],
      unresolved: [],
      unresolvedSummary: "0 generator warnings",
    });
  });
});
