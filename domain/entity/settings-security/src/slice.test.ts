import reducer, {
  restoreSettingsSecurity,
  selectAutoLockTimeout,
  selectHideBalance,
  selectMevProtection,
  setAutoLockTimeout,
  setHideBalance,
  setMevProtection,
  settingsSecurityInitialState,
} from "./slice";
import { mockSettingsSecuritySliceState } from "./slice.mock";

describe("settingsSecurity slice", () => {
  it("starts with the legacy defaults of both apps", () => {
    expect(reducer(undefined, { type: "@@init" })).toEqual({
      hideBalance: false,
      mevProtection: true,
      autoLockTimeout: 10,
    });
  });

  it("changes each value on its own", () => {
    let state = reducer(undefined, setHideBalance(true));
    state = reducer(state, setMevProtection(false));
    state = reducer(state, setAutoLockTimeout(-1));

    expect(state).toEqual({ hideBalance: true, mevProtection: false, autoLockTimeout: -1 });
  });

  it("restores saved values and keeps the others", () => {
    expect(reducer(undefined, restoreSettingsSecurity({ hideBalance: true }))).toEqual({
      ...settingsSecurityInitialState,
      hideBalance: true,
    });
  });

  it("reads each value through its selector", () => {
    const root = mockSettingsSecuritySliceState({ hideBalance: true, autoLockTimeout: 5 });

    expect(selectHideBalance(root)).toBe(true);
    expect(selectMevProtection(root)).toBe(true);
    expect(selectAutoLockTimeout(root)).toBe(5);
  });
});
