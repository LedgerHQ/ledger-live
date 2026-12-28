import React from "react";
import { render } from "@tests/test-renderer";
import { AddAccountExecutorLWM } from "./AddAccountExecutorLWM";

const mockExecutor = jest.fn();

jest.mock("LLM/components/DeviceIntentExecutor", () => ({
  DeviceIntentExecutor: (props: unknown) => {
    mockExecutor(props);
    return null;
  },
}));

describe("AddAccountExecutorLWM", () => {
  beforeEach(() => mockExecutor.mockClear());

  it("runs the flow as add_account and reports where it came from", () => {
    const props = { sourceFlow: "Earn" } as unknown as React.ComponentProps<
      typeof AddAccountExecutorLWM
    >;

    render(<AddAccountExecutorLWM {...props} />);

    expect(mockExecutor).toHaveBeenCalledWith(
      expect.objectContaining({
        sourceFlow: "add_account",
        analyticsProperties: { source: "Earn" },
      }),
    );
  });
});
