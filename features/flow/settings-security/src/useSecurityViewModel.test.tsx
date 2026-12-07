import React, { type ReactNode } from "react";
import { act, renderHook } from "@testing-library/react";
import { track } from "@shared/analytics";
import { SettingsPortProvider } from "@features/flow-settings";
import { I18nWrapper } from "./__tests__/i18nWrapper";
import { createFakeLinking } from "./__tests__/fakeLinking";
import { createFakeSecurityPort } from "./__tests__/fakeSecurityPort";
import type { SecuritySettingsValues } from "./types";
import { SECURITY_URLS } from "./urls";
import { useSecurityViewModel } from "./useSecurityViewModel";

jest.mock("@shared/analytics", () => ({ track: jest.fn() }));

function renderViewModel(initial?: Partial<SecuritySettingsValues>) {
  const fake = createFakeSecurityPort(initial);
  const { openExternal, LinkingWrapper } = createFakeLinking();
  const hook = renderHook(() => useSecurityViewModel({}), {
    wrapper: ({ children }: { children: ReactNode }) => (
      <I18nWrapper>
        <LinkingWrapper>
          <SettingsPortProvider value={fake.port}>{children}</SettingsPortProvider>
        </LinkingWrapper>
      </I18nWrapper>
    ),
  });
  const row = (id: string) => hook.result.current.rows.find(candidate => candidate.id === id);
  return { ...fake, ...hook, openExternal, row };
}

describe("useSecurityViewModel", () => {
  beforeEach(() => jest.mocked(track).mockClear());

  it("lists hide balance, App lock and MEV protection while no password is set", () => {
    const { result } = renderViewModel();

    expect(result.current.rows.map(row => row.id)).toEqual([
      "hideBalance",
      "appLock",
      "mevProtection",
    ]);
  });

  it("adds Change password and Auto-lock once a password is set", () => {
    const { result } = renderViewModel({ passwordSet: true });

    expect(result.current.rows.map(row => row.id)).toEqual([
      "hideBalance",
      "appLock",
      "changePassword",
      "autoLock",
      "mevProtection",
    ]);
  });

  it("reflects the current values in the toggles and the select", () => {
    const { row } = renderViewModel({
      hideBalance: true,
      mevProtection: true,
      passwordSet: true,
      autoLockTimeout: 30,
    });

    expect(row("hideBalance")?.trailing).toMatchObject({ type: "toggle", value: true });
    expect(row("appLock")?.trailing).toMatchObject({ type: "toggle", value: true });
    expect(row("mevProtection")?.trailing).toMatchObject({ type: "toggle", value: true });
    expect(row("autoLock")?.trailing).toMatchObject({ type: "select", value: "30" });
  });

  it("changes hide balance and sends its tracking plan toggle", () => {
    const { row, updates } = renderViewModel();

    act(() => {
      const trailing = row("hideBalance")?.trailing;
      if (trailing?.type === "toggle") trailing.onToggle(true);
    });

    expect(updates).toEqual([{ key: "hideBalance", value: true }]);
    expect(jest.mocked(track).mock.calls).toEqual([
      [
        "toggle_clicked",
        { toggle: "hide balance", enabled: true, page: "Page Settings Security" },
        { mandatory: false },
      ],
    ]);
  });

  it("changes MEV protection and sends its toggle, mandatory and without toggleAction", () => {
    const { row, updates } = renderViewModel({ mevProtection: true });

    act(() => {
      const trailing = row("mevProtection")?.trailing;
      if (trailing?.type === "toggle") trailing.onToggle(false);
    });

    expect(updates).toEqual([{ key: "mevProtection", value: false }]);
    expect(jest.mocked(track).mock.calls).toEqual([
      [
        "toggle_clicked",
        { toggle: "mev protection", enabled: false, page: "Page Settings Security" },
        { mandatory: true },
      ],
    ]);
  });

  it("opens the MEV protection page from the link", () => {
    const { row, openExternal } = renderViewModel();

    row("mevProtection")?.descriptionLink?.onSelect();

    expect(openExternal.mock.calls).toEqual([[SECURITY_URLS.mevProtection]]);
  });

  it("opens the Enter password dialog when App lock is turned on", () => {
    const { row, result, requestAppLock } = renderViewModel({ passwordSet: false });

    act(() => {
      const trailing = row("appLock")?.trailing;
      if (trailing?.type === "toggle") trailing.onToggle(true);
    });

    expect(result.current.passwordDialog).toMatchObject({
      isOpen: true,
      labels: { title: "Enter password" },
    });
    expect(requestAppLock).not.toHaveBeenCalled();
  });

  it.each([
    [false, true],
    [true, false],
  ])(
    "sends the app lock toggle with the new state when a password is set: %s",
    (passwordSet, enabled) => {
      const { row } = renderViewModel({ passwordSet });

      act(() => {
        const trailing = row("appLock")?.trailing;
        if (trailing?.type === "toggle") trailing.onToggle(enabled);
      });

      expect(jest.mocked(track).mock.calls).toEqual([
        [
          "toggle_clicked",
          { toggle: "app lock", enabled, page: "Page Settings Security" },
          { mandatory: false },
        ],
      ]);
    },
  );

  it("opens the Deactivate password dialog when App lock is turned off", () => {
    const { row, result, requestAppLock } = renderViewModel({ passwordSet: true });

    act(() => {
      const trailing = row("appLock")?.trailing;
      if (trailing?.type === "toggle") trailing.onToggle(false);
    });

    expect(result.current.passwordDialog).toMatchObject({
      isOpen: true,
      labels: { title: "Deactivate password" },
    });
    expect(requestAppLock).not.toHaveBeenCalled();
  });

  it("opens Change password from the Change password button, without asking the app", () => {
    const { result, row, requestAppLock } = renderViewModel({ passwordSet: true });

    act(() => {
      const trailing = row("changePassword")?.trailing;
      if (trailing?.type === "button") trailing.onSelect();
    });

    expect(result.current.passwordDialog).toMatchObject({
      isOpen: true,
      labels: { title: "Change password" },
    });
    expect(requestAppLock).not.toHaveBeenCalled();
  });

  it("changes the auto-lock timeout and ignores a value that is not an option", () => {
    const { row, updates } = renderViewModel({ passwordSet: true });

    const trailing = row("autoLock")?.trailing;
    if (trailing?.type === "select") {
      trailing.onSelectOption("60");
      trailing.onSelectOption("7");
    }

    expect(updates).toEqual([{ key: "autoLockTimeout", value: 60 }]);
  });
});
