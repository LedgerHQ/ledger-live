import React from "react";
import { SetupPreviewView } from "./SetupPreviewView";
import type { SetupPreviewProps } from "./types";
import { useSetupPreviewViewModel } from "./useSetupPreviewViewModel";

export function SetupPreview(props: SetupPreviewProps) {
  return <SetupPreviewView {...useSetupPreviewViewModel(props)} />;
}
