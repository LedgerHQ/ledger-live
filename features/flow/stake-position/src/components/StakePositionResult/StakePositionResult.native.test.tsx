import React from "react";
import { render, screen, userEvent } from "@testing-library/react-native";
import { I18nWrapper, STAKE_POSITION_COPY } from "../../__tests__/i18nWrapper";
import { StakePositionResult } from "./StakePositionResult";
import type { StakePositionResultProps } from "./StakePositionResult.types";

function renderResult(props: StakePositionResultProps) {
  render(<StakePositionResult {...props} />, { wrapper: I18nWrapper });
  return userEvent.setup();
}

describe("StakePositionResult (native)", () => {
  it.each([
    ["withdraw", "You'll receive your SOL soon."],
    [
      "deactivate",
      "Deactivation can take a few days. You can withdraw your SOL once it is complete.",
    ],
  ] as const)("should say the %s transaction is signed and open it", async (action, body) => {
    const onViewTransaction = jest.fn();
    const user = renderResult({ outcome: "success", action, ticker: "SOL", onViewTransaction });

    expect(screen.getByText("Transaction signed")).toBeVisible();
    expect(screen.getByText(body)).toBeVisible();

    await user.press(screen.getByRole("button", { name: "View transaction" }));
    expect(onViewTransaction).toHaveBeenCalledTimes(1);
  });

  it("should say the transaction failed and offer to try again", async () => {
    const onRetry = jest.fn();
    const user = renderResult({ outcome: "failure", isSigned: false, onRetry });

    expect(screen.getByText("Transaction failed")).toBeVisible();
    expect(screen.queryByText(STAKE_POSITION_COPY.result.broadcastError)).toBeNull();

    await user.press(screen.getByRole("button", { name: "Try again" }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it("should warn that a signed transaction may still reach the network", () => {
    renderResult({ outcome: "failure", isSigned: true, onRetry: jest.fn() });

    expect(screen.getByText(STAKE_POSITION_COPY.result.broadcastError)).toBeVisible();
  });
});
