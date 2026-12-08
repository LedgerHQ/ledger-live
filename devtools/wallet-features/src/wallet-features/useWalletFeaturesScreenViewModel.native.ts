import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { WalletFeaturesToolProps } from "../types";
import { useWalletFeaturesViewModel } from "./useWalletFeaturesViewModel";

export function useWalletFeaturesScreenViewModel(props: WalletFeaturesToolProps) {
  const viewModel = useWalletFeaturesViewModel(props);
  const { bottom } = useSafeAreaInsets();

  const scrollEscapesHostPadding = { marginBottom: -bottom };
  const contentStyle = { paddingBottom: bottom };

  return { ...viewModel, scrollEscapesHostPadding, contentStyle };
}
