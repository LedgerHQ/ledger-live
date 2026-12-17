import React from "react";
import type { PaySuccessProps } from "./PaySuccess.types";
import { PaySuccessView } from "./PaySuccessView";
import { usePaySuccessViewModel } from "./usePaySuccessViewModel";

export function PaySuccess(props: PaySuccessProps) {
  const viewModel = usePaySuccessViewModel(props);

  return <PaySuccessView {...viewModel} />;
}
