import React from "react";
import { TrackScreen } from "@shared/analytics-react";
import type { AleoAddAccountPageName, AleoAddAccountEventsParams } from "./addAccount.types";
import { LEGACY_ADD_ACCOUNT_FLOW } from "~/renderer/analytics/addAccountFlow";

type AleoTrackAddAccountScreenProps<T extends AleoAddAccountPageName> = {
  page: T;
} & AleoAddAccountEventsParams[T];

export const AleoTrackAddAccountScreen = <T extends AleoAddAccountPageName>({
  page,
  ...props
}: AleoTrackAddAccountScreenProps<T>) => {
  return <TrackScreen category={page} addAccountFlow={LEGACY_ADD_ACCOUNT_FLOW} {...props} />;
};
