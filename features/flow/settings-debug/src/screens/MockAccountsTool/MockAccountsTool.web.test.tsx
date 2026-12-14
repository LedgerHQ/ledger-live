import React from "react";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { MockAccountsRequest } from "../../model/mockAccountsToolVocabulary";
import type { MockAccountsToolPort } from "../../ports";
import { createFakeMockAccountsToolPort } from "../../testing/fakeSettingsDebugPort";
import { I18nWrapper } from "../../testing/i18nWrapper";
import { MockAccountsTool } from "./MockAccountsTool";
import { MOCK_ACCOUNTS_TOOL_TEST_IDS as TEST_IDS } from "./mockAccountsToolTestIds";

function renderTool(overrides: Partial<MockAccountsToolPort> = {}, onBack = jest.fn()) {
  const port = createFakeMockAccountsToolPort(overrides);
  render(
    <I18nWrapper>
      <MockAccountsTool port={port} onBack={onBack} />
    </I18nWrapper>,
  );
  return port;
}

const rowButton = (testID: string) => within(screen.getByTestId(testID)).getByRole("button");
const click = (testID: string) => userEvent.click(screen.getByTestId(testID));

describe("MockAccountsTool", () => {
  it("leaves with the back arrow", async () => {
    const onBack = jest.fn();
    renderTool({}, onBack);

    await userEvent.click(screen.getByLabelText("Back"));

    expect(onBack).toHaveBeenCalledTimes(1);
  });

  it.each<[string, string, MockAccountsRequest]>([
    ["random", "Generate 10 accounts", { kind: "random", count: 10 }],
    ["empty", "Generate empty account", { kind: "empty" }],
    ["stablecoins", "Generate 7 stablecoin accounts", { kind: "stablecoins" }],
    ["stocks", "Generate 3 stock accounts", { kind: "stocks" }],
  ])("generates the %s preset once confirmed", async (preset, label, request) => {
    const port = renderTool();
    const button = rowButton(`settings-debug-mock-accounts-preset-${preset}`);
    expect(button).toHaveTextContent(label);

    await userEvent.click(button);
    expect(port.generate).not.toHaveBeenCalled();
    await click(TEST_IDS.confirmGenerate);

    expect(port.generate).toHaveBeenCalledWith(request);
    expect(await screen.findByText("Generated 1 mock account.")).toBeVisible();
  });

  it("generates nothing when the replacement is cancelled", async () => {
    const port = renderTool();

    await userEvent.click(rowButton(TEST_IDS.preset("empty")));
    await click(TEST_IDS.confirmCancel);

    expect(port.generate).not.toHaveBeenCalled();
  });

  it("shows the failure", async () => {
    renderTool({ generate: jest.fn().mockRejectedValue(new Error("boom")) });

    await userEvent.click(rowButton(TEST_IDS.preset("empty")));
    await click(TEST_IDS.confirmGenerate);

    expect(await screen.findByText("Failed to generate mock accounts.")).toBeVisible();
  });

  it.each([
    ["loading", { count: 0, isLoading: true }],
    ["empty", { count: 0, isLoading: false }],
  ])("disables the stocks preset while %s", (_, stockAccounts) => {
    renderTool({ stockAccounts });

    expect(rowButton(TEST_IDS.preset("stocks"))).toBeDisabled();
  });

  it("filters the currencies by name or ticker", async () => {
    renderTool();
    await userEvent.click(rowButton(TEST_IDS.currencies));

    await userEvent.type(screen.getByTestId(TEST_IDS.pickerSearch), "sol");

    expect(screen.getByTestId(TEST_IDS.pickerCurrency("solana"))).toBeVisible();
    expect(screen.queryByTestId(TEST_IDS.pickerCurrency("bitcoin"))).not.toBeInTheDocument();
  });

  it("generates the picked currencies with their token ids, then clears the selection", async () => {
    const port = renderTool();
    const submit = `${TEST_IDS.tokenIds}-submit`;
    expect(screen.getByTestId(submit)).toBeDisabled();

    await userEvent.click(rowButton(TEST_IDS.currencies));
    for (const id of ["bitcoin", "solana", "bitcoin", "ethereum"]) {
      await click(TEST_IDS.pickerCurrency(id));
    }
    await click(TEST_IDS.pickerDone);
    expect(rowButton(TEST_IDS.currencies)).toHaveTextContent("Ethereum, Solana");

    await userEvent.type(screen.getByTestId(`${TEST_IDS.tokenIds}-input`), " Base/ERC20/USDC ,");
    await click(submit);
    await click(TEST_IDS.confirmGenerate);

    expect(port.generate).toHaveBeenCalledWith({
      kind: "custom",
      currencyIds: ["ethereum", "solana"],
      tokenIds: ["base/erc20/usdc"],
    });
    await screen.findByText("Generated 1 mock account.");
    expect(screen.getByTestId(submit)).toBeDisabled();
  });
});
