import {
  CLOSED_PASSWORD_DIALOG,
  canGoBack,
  canSubmitPassword,
  getPasswordRequest,
  passwordDialogReducer,
  type PasswordDialogEvent,
  type PasswordDialogState,
} from "./passwordDialog";

function run(...events: PasswordDialogEvent[]): PasswordDialogState {
  return events.reduce(passwordDialogReducer, CLOSED_PASSWORD_DIALOG);
}

const typed = (password: string): PasswordDialogEvent => ({ type: "change", password });
const SUBMIT: PasswordDialogEvent = { type: "submit" };
const OPEN_SET: PasswordDialogEvent = { type: "open", step: "set" };
const OPEN_REMOVE: PasswordDialogEvent = { type: "open", step: "remove" };
const OPEN_CHANGE: PasswordDialogEvent = { type: "open", step: "current" };
const VERIFIED: PasswordDialogEvent = { type: "verified" };

describe("passwordDialogReducer", () => {
  it("opens the set step empty", () => {
    expect(run(OPEN_SET)).toEqual({ ...CLOSED_PASSWORD_DIALOG, isOpen: true, step: "set" });
  });

  it("opens the remove step empty, even after a previous attempt", () => {
    const state = run(OPEN_SET, typed("secret"), { type: "toggleReveal" }, OPEN_REMOVE);

    expect(state).toEqual({ ...CLOSED_PASSWORD_DIALOG, isOpen: true, step: "remove" });
  });

  it("moves to the confirm step with an empty, hidden field and keeps the first password", () => {
    const state = run(OPEN_SET, typed("secret"), { type: "toggleReveal" }, SUBMIT);

    expect(state).toMatchObject({
      step: "confirm",
      password: "",
      newPassword: "secret",
      isRevealed: false,
      isSubmitting: false,
    });
  });

  it("shows a mismatch on confirm and stores nothing", () => {
    const state = run(OPEN_SET, typed("secret"), SUBMIT, typed("other"), SUBMIT);

    expect(state).toMatchObject({ step: "confirm", error: "mismatch", isSubmitting: false });
  });

  it("clears the error as soon as the password changes", () => {
    const state = run(OPEN_SET, typed("secret"), SUBMIT, typed("other"), SUBMIT, typed("s"));

    expect(state.error).toBeNull();
  });

  it("submits when the confirmation matches", () => {
    const state = run(OPEN_SET, typed("secret"), SUBMIT, typed("secret"), SUBMIT);

    expect(state).toMatchObject({ step: "confirm", error: null, isSubmitting: true });
  });

  it("submits the remove step with what was typed", () => {
    expect(run(OPEN_REMOVE, typed("secret"), SUBMIT)).toMatchObject({ isSubmitting: true });
  });

  it("ignores a submit with an empty field", () => {
    const opened = run(OPEN_SET);

    expect(passwordDialogReducer(opened, SUBMIT)).toBe(opened);
  });

  it("goes back from confirm to set with the first password", () => {
    const state = run(OPEN_SET, typed("secret"), SUBMIT, typed("other"), SUBMIT, { type: "back" });

    expect(state).toMatchObject({ step: "set", password: "secret", newPassword: "", error: null });
  });

  it("does not go back from the set or remove steps", () => {
    const set = run(OPEN_SET, typed("secret"));
    const remove = run(OPEN_REMOVE, typed("secret"));

    expect(passwordDialogReducer(set, { type: "back" })).toBe(set);
    expect(passwordDialogReducer(remove, { type: "back" })).toBe(remove);
  });

  it("closes on dismiss, forgets the passwords and keeps the step for the closing animation", () => {
    const state = run(OPEN_SET, typed("secret"), SUBMIT, typed("x"), { type: "dismiss" });

    expect(state).toEqual({ ...CLOSED_PASSWORD_DIALOG, step: "confirm" });
  });

  it("keeps the dialog open while the password is being stored", () => {
    const submitting = run(OPEN_REMOVE, typed("secret"), SUBMIT);

    expect(passwordDialogReducer(submitting, { type: "dismiss" })).toBe(submitting);
    expect(passwordDialogReducer(submitting, { type: "back" })).toBe(submitting);
  });

  it("closes once the password is stored", () => {
    const state = run(OPEN_REMOVE, typed("secret"), SUBMIT, { type: "stored" });

    expect(state).toEqual({ ...CLOSED_PASSWORD_DIALOG, step: "remove" });
  });

  it("shows an incorrect password and lets the user try again", () => {
    const state = run(OPEN_REMOVE, typed("wrong"), SUBMIT, {
      type: "rejected",
      error: "incorrectPassword",
    });

    expect(state).toMatchObject({
      isOpen: true,
      password: "wrong",
      error: "incorrectPassword",
      isSubmitting: false,
    });
  });

  it("stays open with the failed error when storing fails", () => {
    const state = run(OPEN_SET, typed("a"), SUBMIT, typed("a"), SUBMIT, { type: "failed" });

    expect(state).toMatchObject({ isOpen: true, error: "failed", isSubmitting: false });
  });

  it("moves a checked current password to the set step, empty and hidden", () => {
    const state = run(OPEN_CHANGE, typed("old"), { type: "toggleReveal" }, SUBMIT, VERIFIED);

    expect(state).toMatchObject({
      step: "set",
      password: "",
      currentPassword: "old",
      isRevealed: false,
      isSubmitting: false,
    });
  });

  it("ignores a check result outside the current step", () => {
    const set = run(OPEN_SET, typed("secret"));

    expect(passwordDialogReducer(set, VERIFIED)).toBe(set);
  });

  it("goes back from the new password to the current one", () => {
    const state = run(OPEN_CHANGE, typed("old"), SUBMIT, VERIFIED, typed("new"), { type: "back" });

    expect(state).toMatchObject({ step: "current", password: "old", currentPassword: "" });
  });

  it("reveals and hides the password", () => {
    expect(run(OPEN_SET, { type: "toggleReveal" }).isRevealed).toBe(true);
    expect(run(OPEN_SET, { type: "toggleReveal" }, { type: "toggleReveal" }).isRevealed).toBe(
      false,
    );
  });
});

describe("getPasswordRequest", () => {
  it("asks to set the confirmed password", () => {
    const state = run(OPEN_SET, typed("secret"), SUBMIT, typed("secret"));

    expect(getPasswordRequest(state)).toEqual({ type: "set", password: "secret" });
  });

  it("asks to remove the password with what was typed", () => {
    expect(getPasswordRequest(run(OPEN_REMOVE, typed("secret")))).toEqual({
      type: "remove",
      password: "secret",
    });
  });

  it("asks to check the current password", () => {
    expect(getPasswordRequest(run(OPEN_CHANGE, typed("old")))).toEqual({
      type: "check",
      password: "old",
    });
  });

  it("asks to change the password once the new one is confirmed", () => {
    const state = run(OPEN_CHANGE, typed("old"), SUBMIT, VERIFIED, typed("new"), SUBMIT);

    expect(getPasswordRequest(passwordDialogReducer(state, typed("new")))).toEqual({
      type: "change",
      currentPassword: "old",
      password: "new",
    });
  });

  it.each([
    ["the set step", run(OPEN_SET, typed("secret"))],
    ["a mismatch", run(OPEN_SET, typed("secret"), SUBMIT, typed("other"))],
    ["an empty field", run(OPEN_REMOVE)],
    ["a submit in progress", run(OPEN_REMOVE, typed("secret"), SUBMIT)],
  ])("asks nothing for %s", (_, state) => {
    expect(getPasswordRequest(state)).toBeNull();
  });
});

describe("canGoBack", () => {
  it("goes back from confirm, and from the new password of a change only", () => {
    expect(canGoBack(run(OPEN_SET, typed("a"), SUBMIT))).toBe(true);
    expect(canGoBack(run(OPEN_CHANGE, typed("old"), SUBMIT, VERIFIED))).toBe(true);
    expect(canGoBack(run(OPEN_SET))).toBe(false);
    expect(canGoBack(run(OPEN_CHANGE))).toBe(false);
    expect(canGoBack(run(OPEN_REMOVE))).toBe(false);
  });
});

describe("canSubmitPassword", () => {
  it("needs a password and no submit in progress", () => {
    expect(canSubmitPassword(run(OPEN_SET))).toBe(false);
    expect(canSubmitPassword(run(OPEN_SET, typed("a")))).toBe(true);
    expect(canSubmitPassword(run(OPEN_REMOVE, typed("a"), SUBMIT))).toBe(false);
  });
});
