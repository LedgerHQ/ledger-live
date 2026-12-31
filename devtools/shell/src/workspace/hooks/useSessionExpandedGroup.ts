import { useCallback } from "react";
import { createSessionState } from "../../utils/sessionState";

const expandedGroup = createSessionState<string | undefined>(undefined);

export const resetSessionExpandedGroup = expandedGroup.reset;

/** The one sidebar group open in this app session, by key: opening a group closes the others. */
export function useSessionExpandedGroup() {
  const [expanded, expandGroup] = expandedGroup.useSessionState();
  const toggleGroup = useCallback(
    (key: string) => expandGroup(expandedGroup.read() === key ? undefined : key),
    [expandGroup],
  );
  return [expanded, toggleGroup, expandGroup] as const;
}
