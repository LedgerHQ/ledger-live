import React from "react";
import { RecoverNewSeedCompletionView } from "./RecoverNewSeedCompletionView";
import {
  useRecoverNewSeedCompletionViewModel,
  type RecoverNewSeedCompletionProps,
} from "./useRecoverNewSeedCompletionViewModel";

export default function RecoverNewSeedCompletion(props: RecoverNewSeedCompletionProps) {
  return <RecoverNewSeedCompletionView {...useRecoverNewSeedCompletionViewModel(props)} />;
}
