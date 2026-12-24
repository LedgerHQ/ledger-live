import React from "react";
import { useTranslation } from "react-i18next";
import { Button, IconButton, Link, TextInput } from "@ledgerhq/lumen-ui-react";
import { SettingsConfirmSheet } from "@features/flow-settings";
import { Eye, EyeCross } from "@ledgerhq/lumen-ui-react/symbols";
import { AnimatedLogo } from "@shared/ui-animated-logo/web";
import type { UnlockScreenViewProps } from "./types";

export function UnlockScreenView({
  theme,
  isLogoAnimationDisabled,
  inputRef,
  password,
  isPasswordVisible,
  hasWrongPassword,
  isSubmitting,
  isSubmitEnabled,
  isHardResetOpen,
  isHardResetting,
  hardResetLabels,
  onPasswordChange,
  onTogglePasswordVisibility,
  onSubmit,
  onOpenHardReset,
  onCloseHardReset,
  onConfirmHardReset,
}: UnlockScreenViewProps): React.JSX.Element {
  const { t } = useTranslation();

  return (
    <div
      className="fixed inset-0 flex items-center justify-center bg-canvas px-24"
      data-testid="lockscreen-container"
    >
      <div className="flex w-full max-w-400 flex-col items-center gap-48">
        <div className="flex items-center justify-center text-base" data-testid="logo">
          <AnimatedLogo
            collapsed
            theme={theme}
            disabled={isLogoAnimationDisabled}
            width={200}
            height={70}
          />
        </div>

        <form onSubmit={onSubmit} className="flex w-full flex-col gap-32">
          <TextInput
            ref={inputRef}
            id="lockscreen-password-input"
            data-testid="lockscreen-password-input"
            type={isPasswordVisible ? "text" : "password"}
            autoFocus
            disabled={isSubmitting}
            hideClearButton
            label={t("settings.security.passwordDialog.inputLabel")}
            value={password}
            onChange={event => onPasswordChange(event.target.value)}
            status={hasWrongPassword ? "error" : undefined}
            helperText={
              hasWrongPassword
                ? t("settings.security.passwordDialog.unlock.wrongPassword")
                : undefined
            }
            suffix={
              <IconButton
                type="button"
                appearance="no-background"
                size="xs"
                icon={isPasswordVisible ? EyeCross : Eye}
                aria-label={t(
                  isPasswordVisible
                    ? "settings.security.passwordDialog.hide"
                    : "settings.security.passwordDialog.reveal",
                )}
                onClick={onTogglePasswordVisibility}
                disabled={isSubmitting}
                data-testid="lockscreen-toggle-password-visibility"
              />
            }
          />

          <div className="flex flex-col items-center gap-24">
            <Link
              appearance="gray"
              size="sm"
              underline
              render={
                <button
                  type="button"
                  onClick={onOpenHardReset}
                  data-testid="lockscreen-forgotten-button"
                />
              }
            >
              {t("settings.security.passwordDialog.unlock.forgotPassword")}
            </Link>

            <Button
              type="submit"
              appearance="base"
              size="md"
              isFull
              disabled={!isSubmitEnabled}
              loading={isSubmitting}
              data-testid="lockscreen-login-button"
            >
              {t("settings.security.passwordDialog.unlock.submit")}
            </Button>
          </div>
        </form>
      </div>

      <SettingsConfirmSheet
        isOpen={isHardResetOpen}
        tone="destructive"
        labels={hardResetLabels}
        isConfirming={isHardResetting}
        onConfirm={onConfirmHardReset}
        onCancel={onCloseHardReset}
        testID="lockscreen-hard-reset-dialog"
        confirmTestID="modal-confirm-button"
        cancelTestID="modal-cancel-button"
      />
    </div>
  );
}
