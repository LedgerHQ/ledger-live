import { useState } from "react";

/** Stays true once set: the OS version changes after the update, the step layout must not. */
export function useLatched(value: boolean): boolean {
  const [latched, setLatched] = useState(value);
  if (value && !latched) setLatched(true);
  return latched || value;
}
