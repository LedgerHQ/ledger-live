import React from "react";
import { SuccessKaraoke } from "../../components/SuccessKaraoke/SuccessKaraoke";
import type { SuccessWebViewProps } from "./types";

export function SuccessView({ onFinish, ...props }: SuccessWebViewProps) {
  return <SuccessKaraoke {...props} onAction={onFinish} />;
}
