import { useCallback } from "react";
import { track } from "@shared/analytics";
import { AddAccountEventName, AddAccountEventParams } from "./addAccount.types";
import { useAddAccountFlowKind } from "./AddAccountFlowKind";

type TrackAddAccountEvent = <T extends AddAccountEventName>(
  eventName: T,
  params: AddAccountEventParams[T],
) => void;

const useAddAccountAnalytics = () => {
  const addAccountFlow = useAddAccountFlowKind();
  const trackAddAccountEvent = useCallback<TrackAddAccountEvent>(
    (eventName, params) => {
      track(eventName, { ...params, addAccountFlow });
    },
    [addAccountFlow],
  );

  return { trackAddAccountEvent };
};

export default useAddAccountAnalytics;
