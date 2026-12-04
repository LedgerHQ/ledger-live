import { useCallback, useMemo, useReducer } from "react";
import { useSettingsPort } from "@features/flow-settings";
import { usePasswordDialogLabels } from "./copy/usePasswordDialogLabels";
import {
  CLOSED_PASSWORD_DIALOG,
  canSubmitPassword,
  getPasswordRequest,
  passwordDialogReducer,
} from "./logic/passwordDialog";
import type { PasswordStoragePort, SecuritySettingsPort } from "./ports";
import type { AppLockFlow } from "./Security.types";
import type { AppLockAction } from "./types";

/**
 * Setting and removing the password go through the section's dialogs, which store it through the
 * port. Changing it stays the app's flow.
 */
export function useAppLockFlow(): AppLockFlow {
  const {
    requestAppLock: startAppFlow,
    setPassword,
    removePassword,
  } = useSettingsPort<SecuritySettingsPort & PasswordStoragePort>();
  const [state, dispatch] = useReducer(passwordDialogReducer, CLOSED_PASSWORD_DIALOG);
  const labels = usePasswordDialogLabels(state.step, state.error);

  const requestAppLock = useCallback(
    (action: AppLockAction) => {
      if (action === "change") startAppFlow(action);
      else dispatch({ type: "open", step: action });
    },
    [startAppFlow],
  );

  const onSubmit = useCallback(async () => {
    const request = getPasswordRequest(state);
    dispatch({ type: "submit" });
    if (!request) return;

    try {
      if (request.type === "set") {
        await setPassword(request.password);
        dispatch({ type: "stored" });
        return;
      }
      const result = await removePassword(request.password);
      dispatch(result === "removed" ? { type: "stored" } : { type: "rejected", error: result });
    } catch (error) {
      console.warn("App lock: storing the password failed", error);
      dispatch({ type: "failed" });
    }
  }, [state, setPassword, removePassword]);

  const onPasswordChange = useCallback(
    (password: string) => dispatch({ type: "change", password }),
    [],
  );
  const onToggleReveal = useCallback(() => dispatch({ type: "toggleReveal" }), []);
  const onBack = useCallback(() => dispatch({ type: "back" }), []);
  const onClose = useCallback(() => dispatch({ type: "dismiss" }), []);

  const passwordDialog = useMemo(
    () => ({
      isOpen: state.isOpen,
      labels,
      password: state.password,
      isRevealed: state.isRevealed,
      isSubmitting: state.isSubmitting,
      canSubmit: canSubmitPassword(state),
      onPasswordChange,
      onToggleReveal,
      onSubmit,
      onBack: state.step === "confirm" ? onBack : undefined,
      onClose,
    }),
    [state, labels, onPasswordChange, onToggleReveal, onSubmit, onBack, onClose],
  );

  return { requestAppLock, passwordDialog };
}
