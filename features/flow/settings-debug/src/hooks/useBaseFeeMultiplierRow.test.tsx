import { act, renderHook } from "@testing-library/react";
import { useSettingsDebugLabels } from "../copy/useSettingsDebugLabels";
import { createFakeSettingsDebugPort } from "../testing/fakeSettingsDebugPort";
import { I18nWrapper } from "../testing/i18nWrapper";
import { useBaseFeeMultiplierRow } from "./useBaseFeeMultiplierRow";

function renderRow(eip1559BaseFeeMultiplier = 1.6) {
  const port = createFakeSettingsDebugPort({ eip1559BaseFeeMultiplier });
  const { result } = renderHook(() => useBaseFeeMultiplierRow(port, useSettingsDebugLabels()), {
    wrapper: I18nWrapper,
  });
  const field = () => {
    const { trailing } = result.current;
    if (trailing?.type !== "textInput") throw new Error(`expected a field, got ${trailing?.type}`);
    return trailing;
  };
  const type = (text: string) => act(() => field().onValueChange(text));
  const apply = () => act(() => field().submit.onSelect());
  return { row: () => result.current, field, type, apply, setValue: port.setValue };
}

describe("the base fee multiplier row", () => {
  it("shows the current multiplier, with Apply off until it changes", () => {
    const { row, field } = renderRow(1.6);

    expect(row().title).toBe("Custom multiplier for the base fee");
    expect(field()).toMatchObject({
      value: "1.6",
      placeholder: "Between 0 and 10",
      submit: { label: "Apply", disabled: true },
    });
  });

  it("writes the typed multiplier on Apply, then shows the stored value again", () => {
    const { field, type, apply, setValue } = renderRow(1.6);

    type("2.5");
    expect(field().submit.disabled).toBe(false);
    apply();

    expect(setValue).toHaveBeenCalledWith({ key: "eip1559BaseFeeMultiplier", value: 2.5 });
    expect(field().value).toBe("1.6");
  });

  it.each(["", "abc", "-1", "10.5"])("keeps Apply off for %j", text => {
    const { field, type, apply, setValue } = renderRow();

    type(text);
    apply();

    expect(field().submit.disabled).toBe(true);
    expect(setValue).not.toHaveBeenCalled();
  });

  it.each([
    ["0", 0],
    ["10", 10],
  ])("accepts the bound %s", (text, multiplier) => {
    const { type, apply, setValue } = renderRow();

    type(text);
    apply();

    expect(setValue).toHaveBeenCalledWith({ key: "eip1559BaseFeeMultiplier", value: multiplier });
  });
});
