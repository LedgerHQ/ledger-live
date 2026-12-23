import { renderHook } from "@testing-library/react";
import { I18nWrapper } from "../__tests__/i18nWrapper";
import { useAddAccountLabels } from "./useAddAccountLabels";

describe("useAddAccountLabels", () => {
  it("should count a single account in the singular", () => {
    const { result } = renderHook(() => useAddAccountLabels(), { wrapper: I18nWrapper });

    expect(result.current.found(1)).toBe("We found 1 account");
  });

  it("should count several accounts in the plural", () => {
    const { result } = renderHook(() => useAddAccountLabels(), { wrapper: I18nWrapper });

    expect(result.current.found(3)).toBe("We found 3 accounts");
  });
});
