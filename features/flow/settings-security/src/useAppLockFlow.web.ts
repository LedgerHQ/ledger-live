import { useCallback, useMemo, useReducer } from "react";
import { useSettingsPort } from "@features/flow-settings";
import { usePasswordDialogLabels } from "./copy/usePasswordDialogLabels";
import {
  CLOSED_PASSWORD_DIALOG,
  canGoBack,
  canSubmitPassword,
  getPasswordRequest,
  passwordDialogReducer,
} from "./logic/passwordDialog";
import type { PasswordStoragePort, SecuritySettingsPort } from "./ports";
import type { AppLockFlow } from "./Security.types";
import type { AppLockAction } from "./types";

const INCORRECT_PASSWORD = { type: "rejected", error: "incorrectPassword" } as const;

/**
 * Setting, changing and removing the password go through the section's dialogs, which check and
 * store it through the port.
 */
export function useAppLockFlow(): AppLockFlow {
  const { setPassword, removePassword, isPasswordCorrect, changePassword } = useSettingsPort<
    SecuritySettingsPort & PasswordStoragePort
  >();
  const [state, dispatch] = useReducer(passwordDialogReducer, CLOSED_PASSWORD_DIALOG);
  const labels = usePasswordDialogLabels(state.step, state.error);

  const requestAppLock = useCallback(
    (action: AppLockAction) =>
      dispatch({ type: "open", step: action === "change" ? "current" : action }),
    [],
  );

  const onSubmit = useCallback(async () => {
    const request = getPasswordRequest(state);
    dispatch({ type: "submit" });
    if (!request) return;

    try {
      switch (request.type) {
        case "set":
          await setPassword(request.password);
          dispatch({ type: "stored" });
          return;
        case "change":
          await changePassword(request.currentPassword, request.password);
          dispatch({ type: "stored" });
          return;
        case "check": {
          const isCorrect = await isPasswordCorrect(request.password);
          dispatch(isCorrect ? { type: "verified" } : INCORRECT_PASSWORD);
          return;
        }
        case "remove": {
          const result = await removePassword(request.password);
          dispatch(result === "removed" ? { type: "stored" } : INCORRECT_PASSWORD);
          return;
        }
      }
    } catch (error) {
      console.warn("App lock: storing the password failed", error);
      dispatch({ type: "failed" });
    }
  }, [state, setPassword, changePassword, isPasswordCorrect, removePassword]);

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
      onBack: canGoBack(state) ? onBack : undefined,
      onClose,
    }),
    [state, labels, onPasswordChange, onToggleReveal, onSubmit, onBack, onClose],
  );

  return { requestAppLock, passwordDialog };
}
