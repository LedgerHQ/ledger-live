import { CLOCK_JUMP_THRESHOLD_MS, createCallTimer, HEARTBEAT_INTERVAL_MS } from "./callTimer";

describe("createCallTimer", () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it("returns the rounded elapsed duration for a normal call", () => {
    let clock = 100;
    const start = createCallTimer({ now: () => clock });

    const stop = start();
    clock += 245.6;

    expect(stop()).toBe(246);
    expect(jest.getTimerCount()).toBe(0);
  });

  it("keeps measuring a genuinely slow call when heartbeats fire on time", () => {
    let clock = 0;
    const start = createCallTimer({ now: () => clock });

    const stop = start();
    for (let i = 0; i < 30; i += 1) {
      clock += HEARTBEAT_INTERVAL_MS;
      jest.advanceTimersByTime(HEARTBEAT_INTERVAL_MS);
    }
    clock += 500;

    expect(stop()).toBe(60_500);
    expect(jest.getTimerCount()).toBe(0);
  });

  it("omits duration when a heartbeat observes a clock jump during the call", () => {
    let clock = 1_000;
    const start = createCallTimer({ now: () => clock });

    const stop = start();
    clock += CLOCK_JUMP_THRESHOLD_MS + 1;
    jest.advanceTimersByTime(HEARTBEAT_INTERVAL_MS);
    clock += 200;

    expect(stop()).toBeUndefined();
    expect(jest.getTimerCount()).toBe(0);
  });

  it("omits duration when the call settles right after wake before the next heartbeat", () => {
    let clock = 1_000;
    const start = createCallTimer({ now: () => clock });

    const stop = start();
    clock += 300_000;

    expect(stop()).toBeUndefined();
    expect(jest.getTimerCount()).toBe(0);
  });

  it("preserves duration for a new call started after wake while an older suspended call settles", () => {
    let clock = 1_000;
    const start = createCallTimer({ now: () => clock });

    const stopSuspended = start();
    clock += 120_000;

    const stopAfterWake = start();
    clock += 150;

    expect(stopAfterWake()).toBe(150);
    expect(stopSuspended()).toBeUndefined();
    expect(jest.getTimerCount()).toBe(0);
  });

  it("clamps a backward clock adjustment to zero", () => {
    let clock = 5_000;
    const start = createCallTimer({ now: () => clock });

    const stop = start();
    clock -= 50;

    expect(stop()).toBe(0);
  });

  it("returns undefined if stopped more than once without underflowing in-flight count", () => {
    let clock = 0;
    const start = createCallTimer({ now: () => clock });

    const first = start();
    const second = start();
    clock += 40;

    expect(first()).toBe(40);
    expect(first()).toBeUndefined();
    expect(jest.getTimerCount()).toBe(1);

    clock += 10;
    expect(second()).toBe(50);
    expect(jest.getTimerCount()).toBe(0);
  });
});
