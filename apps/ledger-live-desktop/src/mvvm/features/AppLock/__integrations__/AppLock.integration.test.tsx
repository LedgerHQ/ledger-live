import React from "react";
import { selectPersistedAgentIntentIdentity } from "@domain/entity-agent-intent-identity";
import { act, render, screen, waitFor } from "tests/testSetup";
import { lock } from "~/renderer/actions/application";
import { useHardReset } from "~/renderer/reset";
import {
  getKey,
  hasBeenDecrypted,
  isEncryptionKeyCorrect,
  setEncryptionKey,
} from "~/renderer/storage";
import { AppLockGate } from "../index";

jest.mock("~/renderer/storage", () => ({
  ...jest.requireActual("~/renderer/storage"),
  getKey: jest.fn(),
  hasBeenDecrypted: jest.fn(),
  isEncryptionKeyCorrect: jest.fn(),
  setEncryptionKey: jest.fn(),
}));

jest.mock("~/renderer/reset", () => ({
  ...jest.requireActual("~/renderer/reset"),
  useHardReset: jest.fn(),
}));

describe("AppLockGate", () => {
  const hardResetMock = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
    hardResetMock.mockResolvedValue(undefined);
    jest.mocked(useHardReset).mockReturnValue(hardResetMock);
  });

  it("renders children directly when the app is unlocked", () => {
    render(
      <AppLockGate>
        <div data-testid="protected-content">Wallet</div>
      </AppLockGate>,
      { initialState: { application: { isLocked: false } } },
    );

    expect(screen.getByTestId("protected-content")).toBeInTheDocument();
    expect(screen.queryByTestId("lockscreen-container")).not.toBeInTheDocument();
  });

  it("reads the Agent Intent identity once the password decrypts app.json", async () => {
    let decrypted = false;
    jest.mocked(hasBeenDecrypted).mockImplementation(() => Promise.resolve(decrypted));
    jest.mocked(setEncryptionKey).mockImplementation(() => {
      decrypted = true;
      return Promise.resolve();
    });
    const stored: Record<string, unknown> = {
      accounts: [],
      trustchain: null,
      agentIntentIdentity: {},
    };
    jest
      .mocked(getKey)
      .mockImplementation((_ns, keyPath) => Promise.resolve(stored[keyPath] as never));

    const { store, user } = render(
      <AppLockGate>
        <div data-testid="protected-content" />
      </AppLockGate>,
      { initialState: { application: { isLocked: true } } },
    );

    expect(screen.getByTestId("lockscreen-login-button")).toBeDisabled();

    await user.type(screen.getByTestId("lockscreen-password-input"), "password");
    expect(screen.getByTestId("lockscreen-login-button")).toBeEnabled();
    await user.click(screen.getByTestId("lockscreen-login-button"));

    await waitFor(() => expect(store.getState().application.isLocked).toBe(false));
    expect(jest.mocked(getKey).mock.calls).toContainEqual(["app", "agentIntentIdentity"]);
    expect(selectPersistedAgentIntentIdentity(store.getState())).toEqual({});
    expect(screen.getByTestId("protected-content")).toBeInTheDocument();
  });

  it("unlocks when the identity read fails and retries the read on the next unlock", async () => {
    let decrypted = false;
    jest.mocked(hasBeenDecrypted).mockImplementation(() => Promise.resolve(decrypted));
    jest.mocked(setEncryptionKey).mockImplementation(() => {
      decrypted = true;
      return Promise.resolve();
    });
    jest.mocked(isEncryptionKeyCorrect).mockResolvedValue(true);
    let identityReads = 0;
    jest.mocked(getKey).mockImplementation((_ns, keyPath) => {
      if (keyPath !== "agentIntentIdentity") {
        return Promise.resolve((keyPath === "accounts" ? [] : null) as never);
      }
      identityReads += 1;
      return identityReads === 1
        ? Promise.reject(new Error("read failed"))
        : Promise.resolve({} as never);
    });

    const { store, user } = render(
      <AppLockGate>
        <div />
      </AppLockGate>,
      { initialState: { application: { isLocked: true } } },
    );

    await user.type(screen.getByTestId("lockscreen-password-input"), "password");
    await user.click(screen.getByTestId("lockscreen-login-button"));
    await waitFor(() => expect(store.getState().application.isLocked).toBe(false));
    expect(identityReads).toBe(1);
    expect(selectPersistedAgentIntentIdentity(store.getState())).toBeUndefined();

    act(() => {
      store.dispatch(lock());
    });
    await user.type(screen.getByTestId("lockscreen-password-input"), "password");
    await user.click(screen.getByTestId("lockscreen-login-button"));

    await waitFor(() => expect(store.getState().application.isLocked).toBe(false));
    expect(identityReads).toBe(2);
    expect(selectPersistedAgentIntentIdentity(store.getState())).toEqual({});
  });

  it("shows an error and clears the password when the submitted password is incorrect", async () => {
    jest.mocked(hasBeenDecrypted).mockResolvedValue(true);
    jest.mocked(isEncryptionKeyCorrect).mockResolvedValue(false);

    const { store, user } = render(
      <AppLockGate>
        <div />
      </AppLockGate>,
      { initialState: { application: { isLocked: true } } },
    );

    const input = screen.getByTestId("lockscreen-password-input");
    await user.type(input, "wrong");
    await user.click(screen.getByTestId("lockscreen-login-button"));

    expect(await screen.findByText(/the password entered is incorrect/i)).toBeInTheDocument();
    expect(input).toHaveValue("");
    expect(store.getState().application.isLocked).toBe(true);

    await user.type(input, "a");
    expect(screen.queryByText(/the password entered is incorrect/i)).not.toBeInTheDocument();
  });

  it("toggles password visibility when clicking the reveal icon button", async () => {
    const { user } = render(
      <AppLockGate>
        <div />
      </AppLockGate>,
      { initialState: { application: { isLocked: true } } },
    );

    const input = screen.getByTestId("lockscreen-password-input");
    const toggle = screen.getByTestId("lockscreen-toggle-password-visibility");

    expect(input).toHaveAttribute("type", "password");
    await user.click(toggle);
    expect(input).toHaveAttribute("type", "text");
    await user.click(toggle);
    expect(input).toHaveAttribute("type", "password");
  });

  it("opens and confirms the hard reset dialog when the user clicks lost password", async () => {
    const { user } = render(
      <AppLockGate>
        <div />
      </AppLockGate>,
      { initialState: { application: { isLocked: true } } },
    );

    await user.click(screen.getByTestId("lockscreen-forgotten-button"));
    expect(await screen.findByTestId("lockscreen-hard-reset-dialog")).toBeInTheDocument();

    await user.click(screen.getByTestId("modal-confirm-button"));
    await waitFor(() => expect(hardResetMock).toHaveBeenCalledTimes(1));
  });
});
