import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { InfoStateToolProps, InfoStateToolViewProps } from "./InfoStateTool.types";
import { useInfoStateToolBaseViewModel } from "./useInfoStateToolBaseViewModel";

const SHEET_BOTTOM_PADDING = 24;

export function useInfoStateToolViewModel(props: InfoStateToolProps): InfoStateToolViewProps {
  const { bottom } = useSafeAreaInsets();
  return {
    ...useInfoStateToolBaseViewModel(props),
    sheetBottomInset: bottom + SHEET_BOTTOM_PADDING,
  };
}
