import React from "react";
import { TrackScreen } from "@shared/analytics-react";
import { AddAccountPageName, AddAccountEventParams } from "./addAccount.types";
import { useAddAccountFlowKind } from "./AddAccountFlowKind";

type TrackAddAccountScreenProps<T extends AddAccountPageName> = {
  page: T;
} & AddAccountEventParams[T];

export const TrackAddAccountScreen = <T extends AddAccountPageName>({
  page,
  ...props
}: TrackAddAccountScreenProps<T>) => {
  const addAccountFlow = useAddAccountFlowKind();
  return <TrackScreen category={page} addAccountFlow={addAccountFlow} {...props} />;
};
