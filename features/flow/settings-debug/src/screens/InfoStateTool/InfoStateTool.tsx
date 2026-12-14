import React from "react";
import type { InfoStateToolProps } from "./InfoStateTool.types";
import { InfoStateToolView } from "./InfoStateToolView";
import { useInfoStateToolViewModel } from "./useInfoStateToolViewModel";

/** Plays with the shared InfoState layout: presets, sizes, visibility and copy length. Desktop only. */
export function InfoStateTool(props: InfoStateToolProps) {
  return <InfoStateToolView {...useInfoStateToolViewModel(props)} />;
}
