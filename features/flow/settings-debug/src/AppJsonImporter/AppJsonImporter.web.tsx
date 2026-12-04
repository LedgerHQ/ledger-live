import React from "react";
import { AppJsonImporterView } from "./AppJsonImporterView";
import type { AppJsonImporterProps } from "./AppJsonImporter.types";
import { useAppJsonImporterViewModel } from "./useAppJsonImporterViewModel";

/** The "Load app.json" row of the Debug section, for desktop only. */
export function AppJsonImporter(props: AppJsonImporterProps) {
  return <AppJsonImporterView {...useAppJsonImporterViewModel(props)} />;
}
