import type { ToastsToolProps } from "../types";
import { ToastsView } from "./ToastsView";
import { useToastsViewModel } from "./useToastsViewModel";

export default function Toasts(props: ToastsToolProps) {
  return <ToastsView {...useToastsViewModel(props)} />;
}
