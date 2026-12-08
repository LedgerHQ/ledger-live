import { act, renderHook } from "@testing-library/react";
import { fakeLottieDebuggerProps } from "../testing/fakeLottieDebugger";
import { I18nWrapper } from "../testing/i18nWrapper";
import { useLottieDebuggerViewModel } from "./useLottieDebuggerViewModel";

describe("useLottieDebuggerViewModel", () => {
  it("keeps the selection on an unknown model or key and on a cleared value", () => {
    const { result } = renderHook(() => useLottieDebuggerViewModel(fakeLottieDebuggerProps), {
      wrapper: I18nWrapper,
    });

    act(() => {
      result.current.modelSelect.onSelect("blue");
      result.current.modelSelect.onSelect(null);
      result.current.animationSelect.onSelect("pinCode");
      result.current.animationSelect.onSelect(null);
    });

    expect(result.current.summary).toBe("Showing 'enterPinCode' for Stax");
  });
});
