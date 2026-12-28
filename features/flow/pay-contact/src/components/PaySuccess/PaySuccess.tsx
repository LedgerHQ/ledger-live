import React from "react";
import type { PaySuccessProps } from "./PaySuccess.types";
import { PaySuccessView } from "./PaySuccessView";
import { usePaySuccessViewModel } from "./usePaySuccessViewModel";

export function PaySuccess(props: PaySuccessProps) {
  return <PaySuccessView {...usePaySuccessViewModel(props)} />;
}
