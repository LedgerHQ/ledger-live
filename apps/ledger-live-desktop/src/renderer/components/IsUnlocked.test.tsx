import React from "react";
import { selectPersistedAgentIntentIdentity } from "@domain/entity-agent-intent-identity";
import { render, screen, waitFor } from "tests/testSetup";
import { getKey, hasBeenDecrypted, setEncryptionKey } from "~/renderer/storage";
import IsUnlocked from "./IsUnlocked";

jest.mock("~/renderer/storage", () => ({
  ...jest.requireActual("~/renderer/storage"),
  getKey: jest.fn(),
  hasBeenDecrypted: jest.fn(),
  setEncryptionKey: jest.fn(),
}));

describe("IsUnlocked", () => {
  it("should read the Agent Intent identity once the password decrypted app.json", async () => {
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
      <IsUnlocked>
        <div />
      </IsUnlocked>,
      { initialState: { application: { isLocked: true } } },
    );

    await user.type(screen.getByTestId("lockscreen-password-input"), "password");
    await user.click(screen.getByTestId("lockscreen-login-button"));

    await waitFor(() => expect(store.getState().application.isLocked).toBe(false));
    expect(jest.mocked(getKey).mock.calls).toContainEqual(["app", "agentIntentIdentity"]);
    expect(selectPersistedAgentIntentIdentity(store.getState())).toEqual({});
  });
});
