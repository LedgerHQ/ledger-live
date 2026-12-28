import { afterEach, beforeEach, describe, expect, it, mock, spyOn } from "bun:test";
import { withOwnSignals } from "./own-signals";

describe.each(["SIGINT", "SIGTERM"] as const)("withOwnSignals on %s", signal => {
  const other = mock(() => {});
  let before: NodeJS.SignalsListener[];

  beforeEach(() => {
    other.mockClear();
    process.on(signal, other);
    before = process.listeners(signal);
  });
  afterEach(() => {
    process.off(signal, other);
  });

  it("sends the first signal to its own handler alone, lets a second one end the process, then gives the others back", async () => {
    const onSignal = mock(() => {});

    await withOwnSignals(onSignal, async () => {
      process.emit(signal);
      expect(process.listenerCount("SIGINT")).toBe(0);
      expect(process.listenerCount("SIGTERM")).toBe(0);
    });

    expect(onSignal).toHaveBeenCalledTimes(1);
    expect(other).not.toHaveBeenCalled();
    expect(process.listeners(signal)).toEqual(before);
  });

  it("never leaves the signal without a listener, which would kill the process", async () => {
    const counts: number[] = [];
    const spies = (["off", "removeAllListeners"] as const).map(method => {
      const real = process[method].bind(process) as (...args: unknown[]) => NodeJS.Process;
      return spyOn(process, method).mockImplementation(((...args: unknown[]) => {
        real(...args);
        counts.push(process.listenerCount(signal));
        return process;
      }) as never);
    });
    try {
      await withOwnSignals(
        () => {},
        async () => {},
      );
    } finally {
      for (const spy of spies) spy.mockRestore();
    }

    expect(Math.min(...counts)).toBeGreaterThan(0);
  });

  it("gives the others back when the work fails", async () => {
    await expect(
      withOwnSignals(
        () => {},
        async () => {
          throw new Error("failed");
        },
      ),
    ).rejects.toThrow("failed");

    expect(process.listeners(signal)).toEqual(before);
  });
});
