import { createLifecycleHub } from "./lifecycleHub";

describe("createLifecycleHub", () => {
  it("calls the listeners registered, until they unsubscribe", () => {
    const lifecycleHub = createLifecycleHub();
    const first = jest.fn();
    const second = jest.fn();
    const unsubscribeFirst = lifecycleHub.subscribe(first);
    lifecycleHub.subscribe(second);

    lifecycleHub.emit({ type: "reset" });
    unsubscribeFirst();
    lifecycleHub.emit({ type: "reset" });

    expect(first).toHaveBeenCalledTimes(1);
    expect(second).toHaveBeenCalledTimes(2);
  });

  it("lists the rotation handlers registered, until they unregister", () => {
    const lifecycleHub = createLifecycleHub();
    const handler = jest.fn();
    const unregister = lifecycleHub.onKeyRotation(handler);
    expect(lifecycleHub.rotationHandlers()).toEqual([handler]);
    unregister();
    expect(lifecycleHub.rotationHandlers()).toEqual([]);
  });
});
