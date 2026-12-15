import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { FloatingButton } from "./FloatingButton";

describe("FloatingButton (web)", () => {
  beforeEach(() => {
    localStorage.clear();
    Object.defineProperty(window, "innerWidth", { value: 1000, configurable: true });
    Object.defineProperty(window, "innerHeight", { value: 800, configurable: true });
  });

  it("renders children inside a fixed draggable container", () => {
    render(
      <FloatingButton testID="floating-btn">
        <button type="button">Action</button>
      </FloatingButton>,
    );

    expect(screen.getByTestId("floating-btn")).toBeTruthy();
    expect(screen.getByText("Action")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Drag to move" })).toBeTruthy();
  });

  it("drags within viewport bounds and persists position when storageKey is set", () => {
    render(
      <FloatingButton testID="floating-btn" storageKey="test-floating-pos" width={100} height={40}>
        <span>Item</span>
      </FloatingButton>,
    );

    const container = screen.getByTestId("floating-btn");
    const handle = screen.getByRole("button", { name: "Drag to move" });

    fireEvent.mouseDown(handle, { clientX: 890, clientY: 690 });
    fireEvent.mouseMove(document, { clientX: 200, clientY: 300 });
    fireEvent.mouseUp(document);

    expect(container.style.left).toBe("200px");
    expect(container.style.top).toBe("300px");
    expect(localStorage.getItem("test-floating-pos")).toBe(JSON.stringify({ x: 200, y: 300 }));
  });

  it("clamps dragged and restored positions to viewport bounds", () => {
    localStorage.setItem("test-floating-pos", JSON.stringify({ x: -500, y: 5000 }));

    render(
      <FloatingButton testID="floating-btn" storageKey="test-floating-pos" width={100} height={40}>
        <span>Item</span>
      </FloatingButton>,
    );

    const container = screen.getByTestId("floating-btn");
    expect(container.style.left).toBe("10px");
    expect(container.style.top).toBe("750px");
  });
});
