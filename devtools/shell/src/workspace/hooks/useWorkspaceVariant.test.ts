import { renderHook } from "@testing-library/react";
import { mockViewportWidth, restoreViewport } from "jest/test-utils";
import { useWorkspaceVariant } from "./useWorkspaceVariant";

afterEach(restoreViewport);

describe("useWorkspaceVariant", () => {
  it.each([
    [1500, "large"],
    [1024, "large"],
    [1023, "standard"],
    [640, "standard"],
    [639, "small"],
    [360, "small"],
  ])("is %s px wide -> %s", (width, variant) => {
    mockViewportWidth(width);
    expect(renderHook(() => useWorkspaceVariant()).result.current).toBe(variant);
  });
});
