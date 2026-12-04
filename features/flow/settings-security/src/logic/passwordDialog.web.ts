export type PasswordDialogStep = "current" | "set" | "confirm" | "remove";

export type PasswordDialogError = "mismatch" | "incorrectPassword" | "failed";

/**
 * The password dialogs of App lock. `newPassword` holds the password typed on the set step until
 * the confirm step checks it. `currentPassword` holds the checked password of a change.
 */
export type PasswordDialogState = Readonly<{
  isOpen: boolean;
  step: PasswordDialogStep;
  password: string;
  newPassword: string;
  currentPassword: string;
  error: PasswordDialogError | null;
  isRevealed: boolean;
  isSubmitting: boolean;
}>;

export type PasswordDialogEvent =
  | Readonly<{ type: "open"; step: "set" | "remove" | "current" }>
  | Readonly<{ type: "change"; password: string }>
  | Readonly<{ type: "toggleReveal" }>
  | Readonly<{ type: "submit" }>
  | Readonly<{ type: "back" }>
  | Readonly<{ type: "dismiss" }>
  | Readonly<{ type: "verified" }>
  | Readonly<{ type: "stored" }>
  | Readonly<{ type: "rejected"; error: PasswordDialogError }>
  | Readonly<{ type: "failed" }>;

/** What a submit asks the app to check or store, `null` when it only moves the dialog. */
export type PasswordRequest =
  | Readonly<{ type: "set" | "remove" | "check"; password: string }>
  | Readonly<{ type: "change"; currentPassword: string; password: string }>;

export const CLOSED_PASSWORD_DIALOG: PasswordDialogState = {
  isOpen: false,
  step: "set",
  password: "",
  newPassword: "",
  currentPassword: "",
  error: null,
  isRevealed: false,
  isSubmitting: false,
};

export function canSubmitPassword(state: PasswordDialogState): boolean {
  return state.password.length > 0 && !state.isSubmitting;
}

export function canGoBack(state: PasswordDialogState): boolean {
  return state.step === "confirm" || (state.step === "set" && state.currentPassword !== "");
}

export function getPasswordRequest(state: PasswordDialogState): PasswordRequest | null {
  if (!canSubmitPassword(state)) return null;
  if (state.step === "remove") return { type: "remove", password: state.password };
  if (state.step === "current") return { type: "check", password: state.password };
  if (state.step !== "confirm" || state.password !== state.newPassword) return null;
  if (state.currentPassword) {
    return { type: "change", currentPassword: state.currentPassword, password: state.newPassword };
  }
  return { type: "set", password: state.newPassword };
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
      if (state.isSubmitting) return state;
      if (state.step === "confirm") {
        return { ...state, step: "set", password: state.newPassword, newPassword: "", error: null };
      }
      if (state.step === "set" && state.currentPassword) {
        return { ...state, step: "current", password: state.currentPassword, currentPassword: "" };
      }
      return state;
    case "dismiss":
      return state.isSubmitting ? state : { ...CLOSED_PASSWORD_DIALOG, step: state.step };
    case "verified":
      if (state.step !== "current") return state;
      return {
        ...state,
        step: "set",
        currentPassword: state.password,
        password: "",
        error: null,
        isRevealed: false,
        isSubmitting: false,
      };
    case "stored":
      return { ...CLOSED_PASSWORD_DIALOG, step: state.step };
    case "rejected":
      return { ...state, error: event.error, isSubmitting: false };
    case "failed":
      return { ...state, error: "failed", isSubmitting: false };
  }
}
