import React from "react";
import { SuccessKaraoke } from "../../components/SuccessKaraoke/SuccessKaraoke";
import type { UnseededSuccessWebViewProps } from "./types";

export function UnseededSuccessView(props: UnseededSuccessWebViewProps) {
  return <SuccessKaraoke {...props} />;
}
