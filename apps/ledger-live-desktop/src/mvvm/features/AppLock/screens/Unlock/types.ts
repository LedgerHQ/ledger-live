import type React from "react";
import type { AnimatedLogoTheme } from "@shared/ui-animated-logo/web";
import type { SettingsConfirmSheetLabels } from "@features/flow-settings";

export type UnlockScreenViewProps = Readonly<{
  theme: AnimatedLogoTheme;
  isLogoAnimationDisabled: boolean;
  inputRef: React.RefObject<HTMLInputElement | null>;
  password: string;
  isPasswordVisible: boolean;
  hasWrongPassword: boolean;
  isSubmitting: boolean;
  isSubmitEnabled: boolean;
  isHardResetOpen: boolean;
  isHardResetting: boolean;
  hardResetLabels: SettingsConfirmSheetLabels;
  onPasswordChange: (value: string) => void;
  onTogglePasswordVisibility: () => void;
  onSubmit: (event: React.FormEvent<HTMLFormElement>) => void;
  onOpenHardReset: () => void;
  onCloseHardReset: () => void;
  onConfirmHardReset: () => void;
}>;

export type UnlockScreenViewModel = UnlockScreenViewProps &
  Readonly<{
    isLocked: boolean;
  }>;
