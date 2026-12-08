import { StrictMode } from "react";
import { renderHook } from "@testing-library/react";
import {
  createOperationTracker,
  type OperationAttributes,
  type OperationSink,
  type OperationTracker,
} from "@shared/observability-operations";
import {
  createUseOperationStatus,
  type OperationStatus,
  type TerminalOperationStatus,
} from "./useOperationStatus";

const createSink = () => ({
  isRecording: () => true,
  start: jest.fn<void, Parameters<OperationSink["start"]>>(),
  succeed: jest.fn<void, Parameters<OperationSink["succeed"]>>(),
  fail: jest.fn<void, Parameters<OperationSink["fail"]>>(),
});

const RUNNING: OperationStatus = { type: "running" };
const SUCCEEDED: OperationStatus = { type: "succeeded" };
const FAILED: OperationStatus = { type: "failed", reason: "ERROR" };

type Props = { status: OperationStatus; attributes?: OperationAttributes; operationKey?: string };

const ATTRIBUTES = { currency_id: "bitcoin", outcome: "pending" };

const STOPS: { status: TerminalOperationStatus; stop: "succeed" | "fail"; call: unknown[] }[] = [
  {
    status: { type: "succeeded", attributes: { outcome: "sanctioned" } },
    stop: "succeed",
    call: ["receive", undefined, { currency_id: "bitcoin", attempt: 1, outcome: "sanctioned" }],
  },
  {
    status: { type: "failed", reason: "ERROR", attributes: { outcome: "mismatch" } },
    stop: "fail",
    call: [
      "receive",
      undefined,
      "ERROR",
      { currency_id: "bitcoin", attempt: 1, outcome: "mismatch" },
    ],
  },
];

describe("useOperationStatus", () => {
  let sink: ReturnType<typeof createSink>;
  let tracker: OperationTracker;
  let useOperationStatus: ReturnType<typeof createUseOperationStatus>;

  beforeEach(() => {
    sink = createSink();
    tracker = createOperationTracker();
    tracker.setSink(sink);
    useOperationStatus = createUseOperationStatus(tracker);
  });

  const render = (initialProps: Props, options: { strict?: boolean } = {}) =>
    renderHook(
      ({ status, attributes, operationKey }: Props) =>
        useOperationStatus("receive", status, { attributes, operationKey }),
      { initialProps, wrapper: options.strict ? StrictMode : undefined },
    );

  it("should start with the attributes and attempt 1 when mounted running", () => {
    render({ status: RUNNING, attributes: { currency_id: "bitcoin" } });

    expect(sink.start).toHaveBeenCalledTimes(1);
    expect(sink.start).toHaveBeenCalledWith("receive", undefined, {
      currency_id: "bitcoin",
      attempt: 1,
    });
    expect(tracker.isActive("receive")).toBe(true);
  });

  it.each(STOPS)(
    "should start and $stop at once when mounted $status.type",
    ({ status, stop, call }) => {
      render({ status, attributes: ATTRIBUTES });

      expect(sink.start).toHaveBeenCalledWith("receive", undefined, { ...ATTRIBUTES, attempt: 1 });
      expect(sink[stop].mock.calls).toEqual([call]);
      expect(tracker.isActive("receive")).toBe(false);
    },
  );

  it.each(STOPS)(
    "should $stop once, with the status attributes over the attributes, when running turns $status.type",
    ({ status, stop, call }) => {
      const { rerender } = render({ status: RUNNING, attributes: ATTRIBUTES });

      rerender({ status, attributes: ATTRIBUTES });
      rerender({ status: { ...status, attributes: undefined }, attributes: ATTRIBUTES });

      expect(sink[stop].mock.calls).toEqual([call]);
      expect(sink.succeed.mock.calls.length + sink.fail.mock.calls.length).toBe(1);
    },
  );

  it("should start on a later render, at attempt 1, when the first start was rejected", () => {
    tracker.setSink(null);
    const { rerender } = render({ status: RUNNING });
    rerender({ status: RUNNING });
    expect(sink.start).not.toHaveBeenCalled();

    tracker.setSink(sink);
    rerender({ status: SUCCEEDED });

    expect(sink.start).toHaveBeenCalledWith("receive", undefined, { attempt: 1 });
    expect(sink.succeed).toHaveBeenCalledWith("receive", undefined, { attempt: 1 });
  });

  it("should keep the attempt of a Retry whose start was rejected until it is accepted", () => {
    const { rerender } = render({ status: RUNNING });
    rerender({ status: FAILED });
    tracker.setSink(null);

    rerender({ status: RUNNING });
    tracker.setSink(sink);
    rerender({ status: RUNNING, attributes: { step: "again" } });

    expect(sink.start).toHaveBeenLastCalledWith("receive", undefined, {
      step: "again",
      attempt: 2,
    });
  });

  it("should report a rejected Retry once recording resumes on an already terminal render", () => {
    const { rerender } = render({ status: RUNNING });
    rerender({ status: FAILED });
    tracker.setSink(null);
    rerender({ status: RUNNING });
    tracker.setSink(sink);

    rerender({ status: SUCCEEDED });

    expect(sink.start).toHaveBeenLastCalledWith("receive", undefined, { attempt: 2 });
    expect(sink.succeed).toHaveBeenCalledWith("receive", undefined, { attempt: 2 });
  });

  it("should start a new attempt when a failed status turns running again", () => {
    const { rerender } = render({ status: RUNNING, attributes: { currency_id: "bitcoin" } });
    rerender({ status: FAILED, attributes: { currency_id: "bitcoin" } });

    rerender({ status: RUNNING, attributes: { currency_id: "bitcoin" } });
    rerender({ status: SUCCEEDED, attributes: { currency_id: "bitcoin" } });

    expect(sink.start).toHaveBeenCalledTimes(2);
    expect(sink.start).toHaveBeenLastCalledWith("receive", undefined, {
      currency_id: "bitcoin",
      attempt: 2,
    });
    expect(sink.succeed).toHaveBeenCalledWith("receive", undefined, {
      currency_id: "bitcoin",
      attempt: 2,
    });
  });

  it("should send nothing more once succeeded", () => {
    const { rerender, unmount } = render({ status: RUNNING });
    rerender({ status: SUCCEEDED });

    rerender({ status: RUNNING });
    rerender({ status: FAILED });
    unmount();

    expect(sink.start).toHaveBeenCalledTimes(1);
    expect(sink.succeed).toHaveBeenCalledTimes(1);
    expect(sink.fail).not.toHaveBeenCalled();
  });

  it("should send nothing when a failed status turns into another terminal status", () => {
    const { rerender } = render({ status: RUNNING });
    rerender({ status: FAILED });

    rerender({ status: { type: "failed", reason: "OTHER" } });
    rerender({ status: SUCCEEDED });

    expect(sink.start).toHaveBeenCalledTimes(1);
    expect(sink.fail).toHaveBeenCalledTimes(1);
    expect(sink.succeed).not.toHaveBeenCalled();
  });

  it("should annotate the attributes whose values change while running, so the stop carries them", () => {
    const { rerender } = render({ status: RUNNING, attributes: { currency_id: "usdt" } });

    rerender({ status: RUNNING, attributes: { currency_id: "usdt", network_id: "ethereum" } });
    tracker.succeed("receive");

    expect(sink.succeed).toHaveBeenCalledWith("receive", undefined, {
      currency_id: "usdt",
      network_id: "ethereum",
      attempt: 1,
    });
  });

  it("should send the attributes known late with an abandon on unmount", () => {
    const { rerender, unmount } = render({ status: RUNNING, attributes: { currency_id: "usdt" } });
    rerender({ status: RUNNING, attributes: { currency_id: "usdt", network_id: "ethereum" } });

    unmount();

    expect(sink.fail).toHaveBeenCalledWith("receive", undefined, "ABANDONED", {
      currency_id: "usdt",
      network_id: "ethereum",
      attempt: 1,
      trigger: "unmount",
    });
  });

  it("should not annotate when fresh attributes keep the same values", () => {
    const annotate = jest.spyOn(tracker, "annotate");
    const { rerender } = render({ status: RUNNING, attributes: { currency_id: "bitcoin" } });

    rerender({ status: RUNNING, attributes: { currency_id: "bitcoin" } });
    rerender({ status: RUNNING, attributes: { currency_id: "bitcoin" } });

    expect(annotate).not.toHaveBeenCalled();
  });

  it("should send nothing for a new status object of the same type and reason", () => {
    const { rerender } = render({ status: { type: "running" } });

    rerender({ status: { type: "running" } });
    rerender({ status: { type: "failed", reason: "ERROR" } });
    rerender({ status: { type: "failed", reason: "ERROR" } });

    expect(sink.start).toHaveBeenCalledTimes(1);
    expect(sink.fail).toHaveBeenCalledTimes(1);
  });

  it("should abandon the running operation when unmounted", () => {
    const { unmount } = render({ status: RUNNING });

    unmount();

    expect(sink.fail).toHaveBeenCalledWith("receive", undefined, "ABANDONED", {
      attempt: 1,
      trigger: "unmount",
    });
    expect(tracker.isActive("receive")).toBe(false);
  });

  it("should not abandon a stopped operation when unmounted", () => {
    const { rerender, unmount } = render({ status: RUNNING });
    rerender({ status: FAILED });
    sink.fail.mockClear();

    unmount();

    expect(sink.fail).not.toHaveBeenCalled();
  });

  it("should keep one running operation at attempt 1 when StrictMode mounts twice", () => {
    const { rerender } = render({ status: RUNNING }, { strict: true });

    expect(tracker.isActive("receive")).toBe(true);
    expect(sink.fail).toHaveBeenCalledTimes(1);
    expect(sink.fail).toHaveBeenCalledWith("receive", undefined, "ABANDONED", {
      attempt: 1,
      trigger: "unmount",
    });
    expect(sink.start).toHaveBeenCalledTimes(2);
    expect(sink.start).toHaveBeenLastCalledWith("receive", undefined, { attempt: 1 });

    rerender({ status: SUCCEEDED });

    expect(sink.succeed).toHaveBeenCalledTimes(1);
    expect(tracker.isActive("receive")).toBe(false);
  });

  it("should count an already terminal operation once when StrictMode mounts twice", () => {
    render({ status: SUCCEEDED }, { strict: true });

    expect(sink.start).toHaveBeenCalledTimes(1);
    expect(sink.succeed).toHaveBeenCalledTimes(1);
    expect(sink.fail).not.toHaveBeenCalled();
  });

  it("should abandon its operation and start the next one at attempt 1 when its key changes", () => {
    const { rerender } = render({ status: RUNNING, operationKey: "a" });
    rerender({ status: FAILED, operationKey: "a" });
    rerender({ status: RUNNING, operationKey: "a" });

    rerender({ status: RUNNING, operationKey: "b" });

    expect(sink.fail).toHaveBeenLastCalledWith("receive", "a", "ABANDONED", {
      attempt: 2,
      trigger: "identity_change",
    });
    expect(sink.start).toHaveBeenLastCalledWith("receive", "b", { attempt: 1 });
    expect(tracker.isActive("receive", { operationKey: "b" })).toBe(true);
  });

  it("should start nothing when the tracker does not record", () => {
    tracker.setSink(null);
    const { rerender, unmount } = render({ status: RUNNING });

    rerender({ status: SUCCEEDED });
    unmount();

    expect(sink.start).not.toHaveBeenCalled();
    expect(sink.succeed).not.toHaveBeenCalled();
    expect(sink.fail).not.toHaveBeenCalled();
  });
});
