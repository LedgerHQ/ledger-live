import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  type KeyboardEvent as ReactKeyboardEvent,
} from "react";
import { matchesKeybinding, type Keybinding } from "./keybindings";

function useLatest<T>(value: T) {
  const ref = useRef(value);
  useLayoutEffect(() => {
    ref.current = value;
  });
  return ref;
}

/** Runs `handler` on a matching keydown anywhere in the window. */
export function useKeybinding(
  binding: Keybinding,
  handler: (event: KeyboardEvent) => void,
  { enabled = true }: Readonly<{ enabled?: boolean }> = {},
) {
  const handlerRef = useLatest(handler);
  const { key, mod, shift } = binding;

  useEffect(() => {
    if (!enabled) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.isComposing) return;
      if (matchesKeybinding(event, { key, mod, shift })) handlerRef.current(event);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [enabled, key, mod, shift, handlerRef]);
}

export type KeybindingHandlers<E extends Element> = ReadonlyArray<
  readonly [Keybinding, (event: ReactKeyboardEvent<E>) => void]
>;

/** An `onKeyDown` for one element: the first matching binding handles the event. */
export function useKeybindingsHandler<E extends Element>(handlers: KeybindingHandlers<E>) {
  const handlersRef = useLatest(handlers);
  return useCallback(
    (event: ReactKeyboardEvent<E>) => {
      if (event.defaultPrevented || event.nativeEvent.isComposing) return;
      const match = handlersRef.current.find(([binding]) => matchesKeybinding(event, binding));
      match?.[1](event);
    },
    [handlersRef],
  );
}
