import { useCallback, useMemo } from "react";
import BigNumber from "bignumber.js";
import Share from "react-native-share";
import type { StateTree } from "@features/flow-settings-debug/native";
import { redactAgentIntentIdentityState } from "@domain/entity-agent-intent-identity";
import { dangerouslyOverrideState } from "~/actions/settings";
import { SettingsActionTypes } from "~/actions/types";
import { useDispatch, useSelector } from "~/context/hooks";
import type { State } from "~/reducers/types";
import logger from "~/logger";
import { leaveAppFor } from "LLM/features/AppLock/adapters/appVisibility";
import { restoreSectionsFromState } from "LLM/features/Settings/persistence/savedSettingsSections";
import { redactAccountPrivateInfo, restoreAccountPrivateInfo } from "./accountPrivateInfoRedaction";

export function useApplicationStateAdapter() {
  const rootState = useSelector(s => s);
  const state = useMemo(
    () => redactAccountPrivateInfo(redactAgentIntentIdentityState(rootState)),
    [rootState],
  );
  const dispatch = useDispatch();

  const onConfirm = useCallback(
    (edited: StateTree) => {
      const next = restoreAccountPrivateInfo(edited, rootState);
      dispatch(dangerouslyOverrideState(next as State));
      restoreSectionsFromState(next as Partial<State>).forEach(action => dispatch(action));
    },
    [dispatch, rootState],
  );

  const onExport = useCallback(async () => {
    const base64 = Buffer.from(JSON.stringify(state)).toString("base64");
    const date = new Date().toISOString().split("T")[0];
    try {
      await leaveAppFor(() =>
        Share.open({
          failOnCancel: false,
          saveToFiles: true,
          type: "text/plain",
          filename: `ledgerwallet-mob-${date}-state`,
          url: `data:text/plain;base64,${base64}`,
        }),
      );
    } catch (err) {
      if ((err as { error?: { code?: string } })?.error?.code !== "ECANCELLED500") {
        logger.critical(err as Error);
      }
    }
  }, [state]);

  const onDebug = useCallback(() => {
    Object.assign(window, { BigNumber });

    let override = false;
    const appState = state;
    // eslint-disable-next-line no-console
    console.log({ state });
    // eslint-disable-next-line no-debugger
    debugger;
    if (__DEV__ && override) {
      dispatch({ type: SettingsActionTypes.DANGEROUSLY_OVERRIDE_STATE, payload: appState });
    }
  }, [dispatch, state]);

  return {
    state: state as unknown as StateTree,
    onConfirm,
    onExport,
    onDebug: __DEV__ ? onDebug : undefined,
  };
}
