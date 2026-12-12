/**
 * @jest-environment jsdom
 * @jest-environment-options {"customExportConditions": [""]}
 */
import { ledgerSyncBackendsExtra } from "../backends";
import { LEDGER_SYNC_TEST_BACKENDS } from "../__tests__/fixtures";
import { renderLedgerSyncHook } from "../__tests__/harness";
import { useLedgerSyncBackends } from "./useLedgerSyncBackends";

describe("useLedgerSyncBackends", () => {
  it("should return the backends of the thunk extra argument", () => {
    const { result } = renderLedgerSyncHook(() => useLedgerSyncBackends(), {
      extraArgument: { other: "service", ...ledgerSyncBackendsExtra(LEDGER_SYNC_TEST_BACKENDS) },
    });

    expect(result.current).toEqual(LEDGER_SYNC_TEST_BACKENDS);
  });

  it("should return the same backends on every render", () => {
    const { result, rerender } = renderLedgerSyncHook(() => useLedgerSyncBackends());
    const first = result.current;

    rerender(undefined);

    expect(result.current).toBe(first);
  });

  it.each([
    ["no thunk extra argument", undefined],
    ["a thunk extra argument without backends", { other: "service" }],
    ["invalid backends", { ledgerSyncBackends: { keyRingApiBaseUrl: "not a url" } }],
  ])("should throw when the store has %s", (_case, extraArgument) => {
    expect(() => renderLedgerSyncHook(() => useLedgerSyncBackends(), { extraArgument })).toThrow(
      expect.objectContaining({ name: "LedgerSyncBackendsMissingError" }),
    );
  });
});

describe("ledgerSyncBackendsExtra", () => {
  it("should put the backends under ledgerSyncBackends", () => {
    expect(ledgerSyncBackendsExtra(LEDGER_SYNC_TEST_BACKENDS)).toEqual({
      ledgerSyncBackends: LEDGER_SYNC_TEST_BACKENDS,
    });
  });

  it.each([
    ["a relative path", { ...LEDGER_SYNC_TEST_BACKENDS, keyRingApiBaseUrl: "/trustchain" }],
    [
      "a non-HTTP protocol",
      { ...LEDGER_SYNC_TEST_BACKENDS, cloudSyncApiBaseUrl: "ftp://cloudsync.test" },
    ],
  ])("should reject %s", (_case, backends) => {
    expect(() => ledgerSyncBackendsExtra(backends)).toThrow(
      expect.objectContaining({ name: "ZodError" }),
    );
  });

  it("should accept a local backend", () => {
    const local = { ...LEDGER_SYNC_TEST_BACKENDS, keyRingApiBaseUrl: "http://localhost:8080" };

    expect(ledgerSyncBackendsExtra(local).ledgerSyncBackends).toEqual(local);
  });
});
