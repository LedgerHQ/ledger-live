import { useCallback, type MouseEvent } from "react";
import type { ToolId } from "@devtools/registry";

export type ToolListItemProps = Readonly<{
  id: ToolId;
  label: string;
  isActive: boolean;
  isOpenInOtherPane?: boolean;
  onOpen: (id: ToolId) => void;
  onOpenInSplit?: (id: ToolId) => void;
}>;

export function useToolListItemViewModel({
  id,
  label,
  isActive,
  isOpenInOtherPane = false,
  onOpen,
  onOpenInSplit,
}: ToolListItemProps) {
  const onPress = useCallback(
    (event: MouseEvent<HTMLButtonElement>) =>
      event.shiftKey && onOpenInSplit ? onOpenInSplit(id) : onOpen(id),
    [id, onOpen, onOpenInSplit],
  );

  return { label, isActive, isOpenInOtherPane, onPress };
}

export type ToolListItemViewModel = ReturnType<typeof useToolListItemViewModel>;
