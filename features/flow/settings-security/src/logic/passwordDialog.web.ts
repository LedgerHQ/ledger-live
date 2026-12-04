export type PasswordDialogStep = "set" | "confirm" | "remove";

export type PasswordDialogError = "mismatch" | "incorrectPassword" | "failed";

/**
 * The password dialogs of App lock. `newPassword` holds the password typed on the set step until
 * the confirm step checks it.
 */
export type PasswordDialogState = Readonly<{
  isOpen: boolean;
  step: PasswordDialogStep;
  password: string;
  newPassword: string;
  error: PasswordDialogError | null;
  isRevealed: boolean;
  isSubmitting: boolean;
}>;

export type PasswordDialogEvent =
  | Readonly<{ type: "open"; step: "set" | "remove" }>
  | Readonly<{ type: "change"; password: string }>
  | Readonly<{ type: "toggleReveal" }>
  | Readonly<{ type: "submit" }>
  | Readonly<{ type: "back" }>
  | Readonly<{ type: "dismiss" }>
  | Readonly<{ type: "stored" }>
  | Readonly<{ type: "rejected"; error: PasswordDialogError }>
  | Readonly<{ type: "failed" }>;

/** What a submit asks the app to store, `null` when it only moves the dialog. */
export type PasswordRequest = Readonly<{ type: "set" | "remove"; password: string }>;

export const CLOSED_PASSWORD_DIALOG: PasswordDialogState = {
  isOpen: false,
  step: "set",
  password: "",
  newPassword: "",
  error: null,
  isRevealed: false,
  isSubmitting: false,
};

export function canSubmitPassword(state: PasswordDialogState): boolean {
  return state.password.length > 0 && !state.isSubmitting;
}

export function getPasswordRequest(state: PasswordDialogState): PasswordRequest | null {
  if (!canSubmitPassword(state)) return null;
  if (state.step === "remove") return { type: "remove", password: state.password };
  if (state.step === "confirm" && state.password === state.newPassword) {
    return { type: "set", password: state.newPassword };
  }
  return null;
}

function submit(state: PasswordDialogState): PasswordDialogState {
  if (!canSubmitPassword(state)) return state;
  if (state.step === "set") {
    return {
      ...state,
      step: "confirm",
      newPassword: state.password,
      password: "",
      isRevealed: false,
    };
  }
  if (getPasswordRequest(state) === null) return { ...state, error: "mismatch" };
  return { ...state, error: null, isSubmitting: true };
}

export function passwordDialogReducer(
  state: PasswordDialogState,
  event: PasswordDialogEvent,
): PasswordDialogState {
  switch (event.type) {
    case "open":
      return { ...CLOSED_PASSWORD_DIALOG, isOpen: true, step: event.step };
    case "change":
      return { ...state, password: event.password, error: null };
    case "toggleReveal":
      return { ...state, isRevealed: !state.isRevealed };
    case "submit":
      return submit(state);
    case "back":
      if (state.step !== "confirm" || state.isSubmitting) return state;
      return { ...state, step: "set", password: state.newPassword, newPassword: "", error: null };
    case "dismiss":
      return state.isSubmitting ? state : { ...CLOSED_PASSWORD_DIALOG, step: state.step };
    case "stored":
      return { ...CLOSED_PASSWORD_DIALOG, step: state.step };
    case "rejected":
      return { ...state, error: event.error, isSubmitting: false };
    case "failed":
      return { ...state, error: "failed", isSubmitting: false };
  }
}
