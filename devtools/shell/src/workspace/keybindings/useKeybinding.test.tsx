import { fireEvent, renderHook } from "@testing-library/react";
import { KEYBINDINGS } from "./keybindings";
import { useKeybinding, useKeybindingsHandler } from "./useKeybinding";

beforeEach(() => jest.spyOn(window.navigator, "platform", "get").mockReturnValue("Win32"));
afterEach(() => jest.restoreAllMocks());

describe("useKeybinding", () => {
  it("runs the handler on the matching key anywhere in the window", () => {
    const handler = jest.fn();
    renderHook(() => useKeybinding(KEYBINDINGS.openSearch, handler));
    fireEvent.keyDown(document.body, { key: "k", ctrlKey: true });
    expect(handler).toHaveBeenCalledTimes(1);
  });

  it("ignores other keys", () => {
    const handler = jest.fn();
    renderHook(() => useKeybinding(KEYBINDINGS.openSearch, handler));
    fireEvent.keyDown(document.body, { key: "j", ctrlKey: true });
    expect(handler).not.toHaveBeenCalled();
  });

  it("ignores an event another handler already consumed", () => {
    const handler = jest.fn();
    renderHook(() => useKeybinding(KEYBINDINGS.openSearch, handler));
    const event = new KeyboardEvent("keydown", { key: "k", ctrlKey: true, cancelable: true });
    event.preventDefault();
    window.dispatchEvent(event);
    expect(handler).not.toHaveBeenCalled();
  });

  it("ignores keys pressed while composing text", () => {
    const handler = jest.fn();
    renderHook(() => useKeybinding(KEYBINDINGS.openSearch, handler));
    fireEvent.keyDown(document.body, { key: "k", ctrlKey: true, isComposing: true });
    expect(handler).not.toHaveBeenCalled();
  });

  it("stops listening when disabled", () => {
    const handler = jest.fn();
    renderHook(() => useKeybinding(KEYBINDINGS.openSearch, handler, { enabled: false }));
    fireEvent.keyDown(document.body, { key: "k", ctrlKey: true });
    expect(handler).not.toHaveBeenCalled();
  });

  it("stops listening on unmount", () => {
    const handler = jest.fn();
    const { unmount } = renderHook(() => useKeybinding(KEYBINDINGS.openSearch, handler));
    unmount();
    fireEvent.keyDown(document.body, { key: "k", ctrlKey: true });
    expect(handler).not.toHaveBeenCalled();
  });

  it("calls the latest handler without listening again", () => {
    const first = jest.fn();
    const second = jest.fn();
    const addEventListener = jest.spyOn(window, "addEventListener");
    const { rerender } = renderHook(
      ({ handler }) => useKeybinding(KEYBINDINGS.openSearch, handler),
      {
        initialProps: { handler: first },
      },
    );
    rerender({ handler: second });
    fireEvent.keyDown(document.body, { key: "k", ctrlKey: true });
    expect(first).not.toHaveBeenCalled();
    expect(second).toHaveBeenCalledTimes(1);
    expect(addEventListener.mock.calls.filter(([type]) => type === "keydown")).toHaveLength(1);
  });
});

const keyDown = (key: string, init: Record<string, unknown> = {}) =>
  ({
    key,
    metaKey: false,
    ctrlKey: false,
    shiftKey: false,
    altKey: false,
    nativeEvent: { isComposing: false },
    ...init,
  }) as never;

describe("useKeybindingsHandler", () => {
  it("runs the handler of the first matching binding only", () => {
    const enter = jest.fn();
    const shiftEnter = jest.fn();
    const { result } = renderHook(() =>
      useKeybindingsHandler<HTMLInputElement>([
        [KEYBINDINGS.openSelectedResult, enter],
        [KEYBINDINGS.openSelectedResultInSplit, shiftEnter],
      ]),
    );
    result.current(keyDown("Enter", { shiftKey: true }));
    expect(enter).not.toHaveBeenCalled();
    expect(shiftEnter).toHaveBeenCalledTimes(1);
  });

  it("ignores keys pressed while composing text", () => {
    const enter = jest.fn();
    const { result } = renderHook(() =>
      useKeybindingsHandler<HTMLInputElement>([[KEYBINDINGS.openSelectedResult, enter]]),
    );
    result.current(keyDown("Enter", { nativeEvent: { isComposing: true } }));
    expect(enter).not.toHaveBeenCalled();
  });

  it("ignores an event another handler already consumed", () => {
    const enter = jest.fn();
    const { result } = renderHook(() =>
      useKeybindingsHandler<HTMLInputElement>([[KEYBINDINGS.openSelectedResult, enter]]),
    );
    result.current(keyDown("Enter", { defaultPrevented: true }));
    expect(enter).not.toHaveBeenCalled();
  });

  it("does nothing when no binding matches", () => {
    const enter = jest.fn();
    const { result } = renderHook(() =>
      useKeybindingsHandler<HTMLInputElement>([[KEYBINDINGS.openSelectedResult, enter]]),
    );
    result.current(keyDown("a"));
    expect(enter).not.toHaveBeenCalled();
  });

  it("keeps the same callback across renders", () => {
    const { result, rerender } = renderHook(() => useKeybindingsHandler<HTMLInputElement>([]));
    const first = result.current;
    rerender();
    expect(result.current).toBe(first);
  });
});
