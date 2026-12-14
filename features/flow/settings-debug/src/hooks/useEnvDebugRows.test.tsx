import { renderHook } from "@testing-library/react";
import type { SettingsRowTrailing } from "@features/flow-settings";
import type { SettingsDebugValues } from "../ports";
import { createFakeSettingsDebugPort } from "../testing/fakeSettingsDebugPort";
import { I18nWrapper } from "../testing/i18nWrapper";
import { useSettingsDebugRows } from "./useSettingsDebugRows";

const ENV_ROW_IDS = [
  "extendedAccountSearch",
  "forceProvider",
  "eip1559MinimumFeesGate",
  "eip1559PriorityFeeLowerGate",
  "eip1559BaseFeeMultiplier",
  "networkLogs",
];

function renderRows(overrides: Partial<Omit<SettingsDebugValues, "userId">> = {}) {
  const port = createFakeSettingsDebugPort(overrides);
  const { result } = renderHook(() => useSettingsDebugRows(port), { wrapper: I18nWrapper });
  const trailingOf = (id: string): SettingsRowTrailing | undefined =>
    result.current.find(row => row.id === id)?.trailing;
  return { rows: result.current, trailingOf, setValue: port.setValue };
}

function toggleOf(trailing: SettingsRowTrailing | undefined) {
  if (trailing?.type !== "toggle") throw new Error(`expected a toggle, got ${trailing?.type}`);
  return trailing;
}

function stepperOf(trailing: SettingsRowTrailing | undefined) {
  if (trailing?.type !== "stepper") throw new Error(`expected a stepper, got ${trailing?.type}`);
  return trailing;
}

describe("the env rows of the Configuration section", () => {
  it("lists My Ledger provider, the EIP1559 gates and multiplier, and network logs after the Recover row", () => {
    const { rows } = renderRows();

    expect(rows.map(({ id }) => id)).toEqual([
      "userId",
      "analyticsConsole",
      "themeToggle",
      "recoverDeeplinks",
      "forceProvider",
      "eip1559MinimumFeesGate",
      "eip1559PriorityFeeLowerGate",
      "eip1559BaseFeeMultiplier",
      "networkLogs",
      "mockServerTransport",
      "restoreSettings",
      "forgetDevices",
    ]);
    expect(rows.filter(({ id }) => ENV_ROW_IDS.includes(id)).map(({ title }) => title)).toEqual([
      "My Ledger provider",
      "Deactivate EIP1559 minimum priority fee gate",
      "Custom priority fee gate",
      "Custom multiplier for the base fee",
      "Enable network logs",
    ]);
  });

  it("shows extended account search when the app provides it, and writes its toggle", () => {
    const { trailingOf, setValue } = renderRows({ extendedAccountSearch: false });

    const toggle = toggleOf(trailingOf("extendedAccountSearch"));
    toggle.onToggle(true);

    expect(toggle.value).toBe(false);
    expect(setValue).toHaveBeenCalledWith({ key: "extendedAccountSearch", value: true });
  });

  it("steps the My Ledger provider from 1 and writes the new provider", () => {
    const { trailingOf, setValue } = renderRows({ forceProvider: 3 });

    const stepper = stepperOf(trailingOf("forceProvider"));
    stepper.onValueChange(4);

    expect(stepper).toMatchObject({ value: 3, min: 1 });
    expect(setValue).toHaveBeenCalledWith({ key: "forceProvider", value: 4 });
  });

  it.each([
    [true, false],
    [false, true],
  ])(
    "shows the deactivation switch off while the minimum fees gate is %s",
    (gate, isDeactivated) => {
      const { trailingOf, setValue } = renderRows({ eip1559MinimumFeesGate: gate });

      const toggle = toggleOf(trailingOf("eip1559MinimumFeesGate"));
      toggle.onToggle(!isDeactivated);

      expect(toggle.value).toBe(isDeactivated);
      expect(setValue).toHaveBeenCalledWith({
        key: "eip1559MinimumFeesGate",
        value: isDeactivated,
      });
    },
  );

  it("shows the priority fee gate as a percentage and writes it back as a ratio", () => {
    const { trailingOf, setValue } = renderRows({ eip1559PriorityFeeLowerGate: 0.85 });

    const stepper = stepperOf(trailingOf("eip1559PriorityFeeLowerGate"));
    stepper.onValueChange(50);

    expect(stepper).toMatchObject({ value: 85, min: 0, max: 100 });
    expect(setValue).toHaveBeenCalledWith({ key: "eip1559PriorityFeeLowerGate", value: 0.5 });
  });

  it("steps the base fee multiplier by 0.1 between 0 and 10 and writes it", () => {
    const { trailingOf, setValue } = renderRows({ eip1559BaseFeeMultiplier: 1.6 });

    const stepper = stepperOf(trailingOf("eip1559BaseFeeMultiplier"));
    stepper.onValueChange(1.7);

    expect(stepper).toMatchObject({ value: 1.6, min: 0, max: 10, step: 0.1 });
    expect(setValue).toHaveBeenCalledWith({ key: "eip1559BaseFeeMultiplier", value: 1.7 });
  });

  it("writes the network logs toggle", () => {
    const { trailingOf, setValue } = renderRows({ networkLogs: true });

    const toggle = toggleOf(trailingOf("networkLogs"));
    toggle.onToggle(false);

    expect(toggle.value).toBe(true);
    expect(setValue).toHaveBeenCalledWith({ key: "networkLogs", value: false });
  });
});
