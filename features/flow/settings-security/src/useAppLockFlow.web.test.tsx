import React, { type ReactNode } from "react";
import { act, renderHook } from "@testing-library/react";
import { SettingsPortProvider } from "@features/flow-settings";
import { I18nWrapper } from "./__tests__/i18nWrapper";
import { createFakeSecurityPort } from "./__tests__/fakeSecurityPort";
import { useAppLockFlow } from "./useAppLockFlow";

function renderFlow() {
  const fake = createFakeSecurityPort();
  const hook = renderHook(() => useAppLockFlow(), {
    wrapper: ({ children }: { children: ReactNode }) => (
      <I18nWrapper>
        <SettingsPortProvider value={fake.port}>{children}</SettingsPortProvider>
      </I18nWrapper>
    ),
  });
  const dialog = () => {
    const { passwordDialog } = hook.result.current;
    if (!passwordDialog) throw new Error("The password dialog is missing");
    return passwordDialog;
  };
  const type = (password: string) => act(() => dialog().onPasswordChange(password));
  const submit = () => act(() => dialog().onSubmit());
  const open = (action: "set" | "change" | "remove") =>
    act(() => hook.result.current.requestAppLock(action));
  return { ...fake, ...hook, dialog, type, submit, open };
}

describe("useAppLockFlow on desktop", () => {
  it("keeps the dialog closed until App lock is pressed", () => {
    const { dialog } = renderFlow();

    expect(dialog().isOpen).toBe(false);
  });

  it("opens Enter password when App lock is turned on, without asking the app", () => {
    const { dialog, open, requestAppLock } = renderFlow();

    open("set");

    expect(dialog()).toMatchObject({
      isOpen: true,
      canSubmit: false,
      onBack: undefined,
      labels: {
        title: "Enter password",
        description:
          "Data on your phone will be encrypted. If you lose this password, you'll need to restore your wallet.",
        inputLabel: "Enter password",
        submit: "Continue",
        error: undefined,
      },
    });
    expect(requestAppLock).not.toHaveBeenCalled();
  });

  it("asks for the password again, then stores it and closes", async () => {
    const { dialog, open, type, submit, setPassword } = renderFlow();

    open("set");
    type("secret");
    await submit();

    expect(dialog()).toMatchObject({
      isOpen: true,
      password: "",
      labels: { title: "Confirm password", submit: "Confirm" },
    });
    expect(dialog().onBack).toEqual(expect.any(Function));
    expect(setPassword).not.toHaveBeenCalled();

    type("secret");
    await submit();

    expect(setPassword.mock.calls).toEqual([["secret"]]);
    expect(dialog().isOpen).toBe(false);
  });

  it("shows a mismatch and does not store the password", async () => {
    const { dialog, open, type, submit, setPassword } = renderFlow();

    open("set");
    type("secret");
    await submit();
    type("other");
    await submit();

    expect(dialog()).toMatchObject({
      isOpen: true,
      labels: { error: "Passwords don't match" },
    });
    expect(setPassword).not.toHaveBeenCalled();
  });

  it("goes back to Enter password with the first password", async () => {
    const { dialog, open, type, submit } = renderFlow();

    open("set");
    type("secret");
    await submit();
    act(() => dialog().onBack?.());

    expect(dialog()).toMatchObject({ password: "secret", labels: { title: "Enter password" } });
  });

  it("stays open when the password cannot be stored", async () => {
    const { dialog, open, type, submit, setPassword } = renderFlow();
    setPassword.mockRejectedValueOnce(new Error("disk full"));

    open("set");
    type("secret");
    await submit();
    type("secret");
    await submit();

    expect(dialog()).toMatchObject({ isOpen: true, isSubmitting: false, canSubmit: true });
  });

  it("opens Deactivate password when App lock is turned off", () => {
    const { dialog, open } = renderFlow();

    open("remove");

    expect(dialog()).toMatchObject({
      isOpen: true,
      labels: {
        title: "Deactivate password",
        description: "Enter your password to deactivate it.",
        submit: "Continue",
      },
    });
  });

  it("shows an incorrect password and keeps the dialog open", async () => {
    const { dialog, open, type, submit, removePassword } = renderFlow();
    removePassword.mockResolvedValueOnce("incorrectPassword");

    open("remove");
    type("wrong");
    await submit();

    expect(removePassword.mock.calls).toEqual([["wrong"]]);
    expect(dialog()).toMatchObject({
      isOpen: true,
      isSubmitting: false,
      labels: { error: "Incorrect password" },
    });
  });

  it.each([
    ["setting", "set" as const, ["secret", "secret"]],
    ["removing", "remove" as const, ["secret"]],
  ])(
    "shows and logs an error when %s the password fails, and keeps the dialog open",
    async (_, action, passwords) => {
      const { dialog, open, type, submit, setPassword, removePassword } = renderFlow();
      const failure = new Error("disk full");
      setPassword.mockRejectedValueOnce(failure);
      removePassword.mockRejectedValueOnce(failure);
      const warn = jest.spyOn(console, "warn").mockImplementation(() => {});

      open(action);
      for (const password of passwords) {
        type(password);
        await submit();
      }

      expect(dialog()).toMatchObject({
        isOpen: true,
        isSubmitting: false,
        labels: { error: "Something went wrong. Please try again." },
      });
      expect(warn).toHaveBeenCalledWith("App lock: storing the password failed", failure);
      warn.mockRestore();
    },
  );

  it("removes the password and closes", async () => {
    const { dialog, open, type, submit, removePassword } = renderFlow();

    open("remove");
    type("secret");
    await submit();

    expect(removePassword.mock.calls).toEqual([["secret"]]);
    expect(dialog().isOpen).toBe(false);
  });

  it("reveals the password and names the eye button after what it does", () => {
    const { dialog, open } = renderFlow();

    open("set");
    expect(dialog()).toMatchObject({ isRevealed: false, labels: { reveal: "Show password" } });

    act(() => dialog().onToggleReveal());
    expect(dialog()).toMatchObject({ isRevealed: true, labels: { hide: "Hide password" } });
  });

  it("closes and forgets the password", () => {
    const { dialog, open, type } = renderFlow();

    open("set");
    type("secret");
    act(() => dialog().onClose());

    expect(dialog()).toMatchObject({ isOpen: false, password: "" });
  });

  it("opens Change password on the current password, without asking the app", () => {
    const { dialog, open, requestAppLock } = renderFlow();

    open("change");

    expect(dialog()).toMatchObject({
      isOpen: true,
      onBack: undefined,
      labels: {
        title: "Change password",
        description: "Enter your current password.",
        submit: "Continue",
      },
    });
    expect(requestAppLock).not.toHaveBeenCalled();
  });

  it("checks the current password, then changes it to the confirmed new one", async () => {
    const { dialog, open, type, submit, isPasswordCorrect, changePassword, setPassword } =
      renderFlow();

    open("change");
    type("old");
    await submit();

    expect(isPasswordCorrect.mock.calls).toEqual([["old"]]);
    expect(dialog()).toMatchObject({ password: "", labels: { title: "Enter password" } });
    expect(dialog().onBack).toEqual(expect.any(Function));

    type("new");
    await submit();
    type("new");
    await submit();

    expect(changePassword.mock.calls).toEqual([["old", "new"]]);
    expect(setPassword).not.toHaveBeenCalled();
    expect(dialog().isOpen).toBe(false);
  });

  it("shows an incorrect current password and stays on it", async () => {
    const { dialog, open, type, submit, isPasswordCorrect, changePassword } = renderFlow();
    isPasswordCorrect.mockResolvedValueOnce(false);

    open("change");
    type("wrong");
    await submit();

    expect(dialog()).toMatchObject({
      isOpen: true,
      password: "wrong",
      labels: { title: "Change password", error: "Incorrect password" },
    });
    expect(changePassword).not.toHaveBeenCalled();
  });

  it("goes back from the new password to the current one", async () => {
    const { dialog, open, type, submit } = renderFlow();

    open("change");
    type("old");
    await submit();
    act(() => dialog().onBack?.());

    expect(dialog()).toMatchObject({ password: "old", labels: { title: "Change password" } });
  });
});
