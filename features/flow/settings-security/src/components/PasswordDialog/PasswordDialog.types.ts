export type PasswordDialogLabels = Readonly<{
  title: string;
  description: string;
  inputLabel: string;
  submit: string;
  reveal: string;
  hide: string;
  error?: string;
}>;

/** `onBack` is only set on the step that can go back. */
export type PasswordDialogProps = Readonly<{
  isOpen: boolean;
  labels: PasswordDialogLabels;
  password: string;
  isRevealed: boolean;
  isSubmitting: boolean;
  canSubmit: boolean;
  onPasswordChange: (password: string) => void;
  onToggleReveal: () => void;
  onSubmit: () => Promise<void>;
  onBack?: () => void;
  onClose: () => void;
  testID?: string;
}>;
