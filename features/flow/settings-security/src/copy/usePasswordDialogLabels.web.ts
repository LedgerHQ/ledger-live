import { useMemo } from "react";
import { useTranslation } from "@shared/i18n";
import type { PasswordDialogLabels } from "../components/PasswordDialog/PasswordDialog.types";
import type { PasswordDialogError, PasswordDialogStep } from "../logic/passwordDialog";

/** The wording of one step of the password dialogs, with its error when there is one. */
export function usePasswordDialogLabels(
  step: PasswordDialogStep,
  error: PasswordDialogError | null,
): PasswordDialogLabels {
  const { t } = useTranslation();

  return useMemo(
    () => ({
      title: t(`settings.security.passwordDialog.${step}.title`),
      description: t(`settings.security.passwordDialog.${step}.description`),
      submit: t(`settings.security.passwordDialog.${step}.submit`),
      inputLabel: t("settings.security.passwordDialog.inputLabel"),
      reveal: t("settings.security.passwordDialog.reveal"),
      hide: t("settings.security.passwordDialog.hide"),
      error: error ? t(`settings.security.passwordDialog.errors.${error}`) : undefined,
    }),
    [t, step, error],
  );
}
