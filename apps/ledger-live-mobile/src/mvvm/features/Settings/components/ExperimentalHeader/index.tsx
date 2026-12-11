import React from "react";
import { ExperimentalHeaderView } from "./ExperimentalHeaderView";
import { useExperimentalHeaderViewModel } from "./useExperimentalHeaderViewModel";

export function ExperimentalHeader() {
  return <ExperimentalHeaderView {...useExperimentalHeaderViewModel()} />;
}
export { HEIGHT, useExperimentalHeaderViewModel } from "./useExperimentalHeaderViewModel";
export { useIsExperimentalHeaderVisible } from "./useExperimentalHeaderState";
