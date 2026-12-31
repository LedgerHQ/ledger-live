import { act, renderHook } from "@support/jest/devtools/web";
import type { LiveLogsSource } from "../types";
import { useLiveLogs } from "./useLiveLogs";

/** As the logs of a connected app: a change on subscribe, and nothing left once unsubscribed. */
function createRemoteLive(): LiveLogsSource {
  let logs: unknown[] = [];
  return {
    name: "the connected app",
    getSnapshot: () => ({ status: logs.length > 0 ? "live" : "waiting", logs }),
    subscribe(onChange) {
      logs = [{ message: "a" }];
      onChange();
      return () => {
        logs = [];
      };
    },
  };
}

describe("useLiveLogs", () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it("keeps the last logs when paused right after subscribing", () => {
    const live = createRemoteLive();
    const { result, rerender } = renderHook(({ isPaused }) => useLiveLogs(live, isPaused), {
      initialProps: { isPaused: false },
    });

    rerender({ isPaused: true });
    act(() => jest.runAllTimers());

    expect(result.current.status).toBe("live");
    expect(result.current.entries.map(({ message }) => message)).toEqual(["a"]);
  });
});
