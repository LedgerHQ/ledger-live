import { useCallback } from "react";
import { track } from "@shared/analytics";
import { AddAccountEventName, AddAccountEventParams } from "./addAccount.types";
import { LEGACY_ADD_ACCOUNT_FLOW } from "~/renderer/analytics/addAccountFlow";

type TrackAddAccountEvent = <T extends AddAccountEventName>(
  eventName: T,
  params: AddAccountEventParams[T],
) => void;

const useAddAccountAnalytics = () => {
  const trackAddAccountEvent = useCallback<TrackAddAccountEvent>((eventName, params) => {
    track(eventName, { ...params, addAccountFlow: LEGACY_ADD_ACCOUNT_FLOW });
  }, []);

  return { trackAddAccountEvent };
};

export default useAddAccountAnalytics;
