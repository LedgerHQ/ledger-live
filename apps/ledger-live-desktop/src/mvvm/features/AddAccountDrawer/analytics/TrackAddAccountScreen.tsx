import React from "react";
import { TrackScreen } from "@shared/analytics-react";
import { AddAccountPageName, AddAccountEventParams } from "./addAccount.types";
import { LEGACY_ADD_ACCOUNT_FLOW } from "~/renderer/analytics/addAccountFlow";

type TrackAddAccountScreenProps<T extends AddAccountPageName> = {
  page: T;
} & AddAccountEventParams[T];

export const TrackAddAccountScreen = <T extends AddAccountPageName>({
  page,
  ...props
}: TrackAddAccountScreenProps<T>) => {
  return <TrackScreen category={page} addAccountFlow={LEGACY_ADD_ACCOUNT_FLOW} {...props} />;
};
