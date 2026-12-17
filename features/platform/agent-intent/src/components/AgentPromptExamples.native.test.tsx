import React from "react";
import { screen, userEvent, within } from "@testing-library/react-native";
import { renderWithProviders } from "../testing/renderWithProviders";
import { AgentPromptExamples } from "./AgentPromptExamples";

describe("AgentPromptExamples (Native)", () => {
  it("should show each example with its title, prompt and kind", () => {
    renderWithProviders(<AgentPromptExamples onCopyExample={jest.fn()} />);

    expect(screen.getAllByTestId(/^agent-intent-example-/)).toHaveLength(6);
    const portfolio = screen.getByTestId("agent-intent-example-analyzePortfolio");
    expect(within(portfolio).getByText("Analyze my portfolio")).toBeVisible();
    expect(within(portfolio).getByText("Read-only")).toBeVisible();
    expect(
      within(screen.getByTestId("agent-intent-example-buyGiftCard")).getByText("Needs approval"),
    ).toBeVisible();
  });

  it("should copy the prompt of the pressed example", async () => {
    const onCopyExample = jest.fn();
    const user = userEvent.setup();
    renderWithProviders(<AgentPromptExamples onCopyExample={onCopyExample} />);

    await user.press(screen.getByLabelText("Copy the Pay my invoices prompt"));

    expect(onCopyExample).toHaveBeenCalledWith(
      "When an invoice arrives in my inbox, prepare the payment in [asset] via Ledger Agent Intent. Include the sender and invoice number so I can double-check.",
    );
    expect(onCopyExample).toHaveBeenCalledTimes(1);
  });

  it("should show no copy buttons when the examples cannot be copied", () => {
    renderWithProviders(<AgentPromptExamples />);

    expect(screen.getByTestId("agent-intent-example-payInvoices")).toBeVisible();
    expect(screen.queryByLabelText("Copy the Pay my invoices prompt")).toBeNull();
  });
});
