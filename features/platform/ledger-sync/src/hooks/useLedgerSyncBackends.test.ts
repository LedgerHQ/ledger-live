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
  ])("should throw when the store has %s", (_case, extraArgument) => {
    expect(() => renderLedgerSyncHook(() => useLedgerSyncBackends(), { extraArgument })).toThrow(
      expect.objectContaining({ name: "LedgerSyncBackendsMissingError" }),
    );
  });

  it("should throw with the invalid field as the cause when the backends are invalid", () => {
    const extraArgument = {
      ledgerSyncBackends: { ...LEDGER_SYNC_TEST_BACKENDS, keyRingApiBaseUrl: "not a url" },
    };

    const error = errorOf(() =>
      renderLedgerSyncHook(() => useLedgerSyncBackends(), { extraArgument }),
    );

    expect(error).toMatchObject({ name: "LedgerSyncBackendsMissingError" });
    expect(issuePathsOf(error?.cause)).toEqual([["ledgerSyncBackends", "keyRingApiBaseUrl"]]);
  });
});

describe("ledgerSyncBackendsExtra", () => {
  it("should put the backends under ledgerSyncBackends", () => {
    expect(ledgerSyncBackendsExtra(LEDGER_SYNC_TEST_BACKENDS)).toEqual({
      ledgerSyncBackends: LEDGER_SYNC_TEST_BACKENDS,
    });
  });

  it.each([
    ["a relative path", { keyRingApiBaseUrl: "/trustchain" }, "keyRingApiBaseUrl"],
    ["a non-HTTP protocol", { cloudSyncApiBaseUrl: "ftp://cloudsync.test" }, "cloudSyncApiBaseUrl"],
  ])("should reject %s on its field", (_case, override, field) => {
    const error = errorOf(() =>
      ledgerSyncBackendsExtra({ ...LEDGER_SYNC_TEST_BACKENDS, ...override }),
    );

    expect(error).toMatchObject({ name: "ZodError" });
    expect(issuePathsOf(error)).toEqual([[field]]);
  });

  it("should accept a local backend", () => {
    const local = { ...LEDGER_SYNC_TEST_BACKENDS, keyRingApiBaseUrl: "http://localhost:8080" };

    expect(ledgerSyncBackendsExtra(local).ledgerSyncBackends).toEqual(local);
  });
});

function errorOf(run: () => unknown): Error | undefined {
  try {
    run();
  } catch (error) {
    return error instanceof Error ? error : undefined;
  }
  return undefined;
}

function issuePathsOf(error: unknown): unknown[] {
  if (!(error instanceof Error) || !("issues" in error) || !Array.isArray(error.issues)) return [];
  return error.issues.map((issue: { path: unknown }) => issue.path);
}
