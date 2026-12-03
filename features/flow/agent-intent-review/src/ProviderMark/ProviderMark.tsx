import React from "react";
import type { ProviderMarkProps } from "./ProviderMark.types";
import { ProviderMarkView } from "./ProviderMarkView";
import { useProviderMarkViewModel } from "./useProviderMarkViewModel";

export function ProviderMark(props: ProviderMarkProps) {
  return <ProviderMarkView {...useProviderMarkViewModel(props)} />;
}
