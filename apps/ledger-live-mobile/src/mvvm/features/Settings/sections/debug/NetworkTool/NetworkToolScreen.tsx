import React, { useEffect, useReducer } from "react";
import {
  troubleshootOverObservable,
  troubleshootOverObservableReducer,
} from "@ledgerhq/live-common/network-troubleshooting/index";
import { NetworkTool } from "@features/flow-settings-debug/native";
import { SettingsScrollView } from "@features/flow-settings/native";

export function NetworkToolScreen() {
  const [state, dispatch] = useReducer(troubleshootOverObservableReducer, []);

  useEffect(() => {
    const subscription = troubleshootOverObservable().subscribe(dispatch);
    return () => subscription.unsubscribe();
  }, []);

  return (
    <SettingsScrollView>
      <NetworkTool checks={state.map(({ title, status }) => ({ title, status }))} />
    </SettingsScrollView>
  );
}
