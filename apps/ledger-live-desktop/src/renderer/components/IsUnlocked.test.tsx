import React from "react";
import { selectPersistedAgentIntentIdentity } from "@domain/entity-agent-intent-identity";
import { mockPendingEnergyRent } from "@domain/entity-pending-energy-rent/schema.mock";
import {
  getRentHold,
  resetRentsForTests,
} from "@ledgerhq/live-common/bridge/generic-coin-framework/sponsoredRents";
import { act, render, screen, waitFor } from "tests/testSetup";
import { lock } from "~/renderer/actions/application";
import {
  getKey,
  hasBeenDecrypted,
  isEncryptionKeyCorrect,
  openPendingEnergyRents,
  setEncryptionKey,
} from "~/renderer/storage";
import IsUnlocked from "./IsUnlocked";

jest.mock("~/renderer/storage", () => ({
  ...jest.requireActual("~/renderer/storage"),
  getKey: jest.fn(),
  hasBeenDecrypted: jest.fn(),
  isEncryptionKeyCorrect: jest.fn(),
  openPendingEnergyRents: jest.fn(),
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

  it("should read the pending energy rents once the password decrypted app.json, without waiting for them", async () => {
    resetRentsForTests(null);
    const rent = mockPendingEnergyRent();
    let decrypted = false;
    jest.mocked(hasBeenDecrypted).mockImplementation(() => Promise.resolve(decrypted));
    jest.mocked(setEncryptionKey).mockImplementation(() => {
      decrypted = true;
      return Promise.resolve();
    });
    jest
      .mocked(getKey)
      .mockImplementation((_ns, keyPath) =>
        Promise.resolve((keyPath === "accounts" ? [] : null) as never),
      );
    let answer!: (rents: unknown) => void;
    jest.mocked(openPendingEnergyRents).mockReturnValue({
      load: () => new Promise(resolve => (answer = resolve)),
      save: () => Promise.resolve(),
    });
    const { store, user } = render(
      <IsUnlocked>
        <div />
      </IsUnlocked>,
      { initialState: { application: { isLocked: true } } },
    );

    await user.type(screen.getByTestId("lockscreen-password-input"), "password");
    await user.click(screen.getByTestId("lockscreen-login-button"));
    await waitFor(() => expect(store.getState().application.isLocked).toBe(false));
    expect(getRentHold(rent.mainAccountId)).toBeNull();

    answer([rent]);
    await waitFor(() =>
      expect(getRentHold(rent.mainAccountId)?.rent.paymentTxId).toBe(rent.paymentTxId),
    );
  });

  it("should unlock when the identity read fails, and retry the read on the next unlock", async () => {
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
      <IsUnlocked>
        <div />
      </IsUnlocked>,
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
});
