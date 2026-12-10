import type { RefObject } from "react";

export function safeGetRefValue<T>(ref: RefObject<T>): NonNullable<T> {
  if (ref.current == null) {
    throw new Error("Ref object doesn't have a current value");
  }
  return ref.current;
}
