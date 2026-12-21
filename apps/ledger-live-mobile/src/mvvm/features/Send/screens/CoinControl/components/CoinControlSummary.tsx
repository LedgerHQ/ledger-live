import { Box, Divider } from "@ledgerhq/lumen-ui-rnative";
import React from "react";
import { NetworkFeesRow } from "../../../components/NetworkFeesRow";
import { NetworkFeesViewModel } from "../../../types";
import type { CoinControlChangeToReturnViewModel } from "@ledgerhq/live-common/flows/send/coinControl/hooks/useCoinControlScreenViewModelCore";
import { ChangeToReturn } from "./ChangeToReturn";

type CoinControlSummaryProps = Readonly<{
  changeToReturn: CoinControlChangeToReturnViewModel;
  networkFees: NetworkFeesViewModel;
}>;

export function CoinControlSummary({ changeToReturn, networkFees }: CoinControlSummaryProps) {
  return (
    <Box lx={{ paddingVertical: "s8" }} testID="coin-control-summary">
      <Divider />
      <ChangeToReturn changeToReturn={changeToReturn} />
      <NetworkFeesRow viewModel={networkFees} />
    </Box>
  );
}
