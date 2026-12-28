import React from "react";
import { TrackScreen } from "@shared/analytics-react";
import { useAddAccountFlowKind } from "LLD/features/AddAccountDrawer/analytics/AddAccountFlowKind";
import type { AleoAddAccountPageName, AleoAddAccountEventsParams } from "./addAccount.types";

type AleoTrackAddAccountScreenProps<T extends AleoAddAccountPageName> = {
  page: T;
} & AleoAddAccountEventsParams[T];

export const AleoTrackAddAccountScreen = <T extends AleoAddAccountPageName>({
  page,
  ...props
}: AleoTrackAddAccountScreenProps<T>) => {
  const addAccountFlow = useAddAccountFlowKind();
  return <TrackScreen category={page} addAccountFlow={addAccountFlow} {...props} />;
};
