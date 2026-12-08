import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { ContactsToolProps } from "../types";
import { useContactsViewModel } from "./useContactsViewModel";

export function useContactsScreenViewModel(props: ContactsToolProps) {
  const viewModel = useContactsViewModel(props);
  const { bottom } = useSafeAreaInsets();

  const scrollEscapesHostPadding = { marginBottom: -bottom };
  const contentStyle = { paddingBottom: bottom };

  return { ...viewModel, scrollEscapesHostPadding, contentStyle };
}
