import { runWhenIdle } from "./runWhenIdle";

describe("runWhenIdle", () => {
  it("should run the task once the idle callback fires, not synchronously", () => {
    const task = jest.fn();

    runWhenIdle(task);

    expect(task).not.toHaveBeenCalled();

    jest.runOnlyPendingTimers();

    expect(task).toHaveBeenCalledTimes(1);
  });

  it("should not run the task when cancelled before the idle callback fires", () => {
    const task = jest.fn();

    const cancel = runWhenIdle(task);
    cancel();
    jest.runOnlyPendingTimers();

    expect(task).not.toHaveBeenCalled();
  });
});
