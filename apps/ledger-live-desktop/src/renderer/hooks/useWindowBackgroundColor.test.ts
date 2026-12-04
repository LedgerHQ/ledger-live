import { renderHook } from "@testing-library/react";
import { getWindowBackgroundColor } from "~/config/windowBackground";
import { system } from "~/renderer/bridge";
import { useWindowBackgroundColor } from "./useWindowBackgroundColor";

describe("useWindowBackgroundColor", () => {
  it("should paint the native window with the canvas color of the color scheme", () => {
    renderHook(() => useWindowBackgroundColor("dark"));

    expect(system.setWindowBackgroundColor).toHaveBeenCalledWith(getWindowBackgroundColor("dark"));
  });

  it("should repaint the native window when the color scheme changes", () => {
    const { rerender } = renderHook(
      ({ colorScheme }: { colorScheme: "light" | "dark" }) => useWindowBackgroundColor(colorScheme),
      { initialProps: { colorScheme: "dark" } },
    );

    rerender({ colorScheme: "light" });

    expect(system.setWindowBackgroundColor).toHaveBeenLastCalledWith(
      getWindowBackgroundColor("light"),
    );
  });
});
