import React, { useEffect } from "react";
import { Route, Routes } from "react-router";
import type { AddAccountFlowProps } from "@features/flow-account-add";
import { SettingsRoute } from "LLD/features/Settings";
import { INITIAL_STATE as SETTINGS_INITIAL_STATE } from "~/renderer/reducers/settings";
import { fireEvent, render, screen, waitFor, withFlagOverrides } from "tests/testSetup";

type FlowProps = AddAccountFlowProps<unknown, string>;

jest.mock("@features/flow-account-add", () => ({
  AddAccount: function MockAddAccount({ currency, sourceFlow, onComplete, onCancel }: FlowProps) {
    useEffect(
      () => () => {
        queueMicrotask(() => onCancel("close"));
      },
      [onCancel],
    );
    return (
      <div data-testid="mock-add-account">
        <span>{`${currency.name} from ${sourceFlow}`}</span>
        <button onClick={() => onComplete([{}, {}] as never)}>Add two accounts</button>
        <button onClick={() => onCancel("back")}>Cancel the flow</button>
      </div>
    );
  },
}));

jest.mock("@ledgerhq/live-common/currencies/index", () => {
  const actual = jest.requireActual("@ledgerhq/live-common/currencies/index");
  const { getCryptoCurrencyById } = jest.requireActual("@domain/entity-currency-crypto");
  return {
    ...actual,
    listSupportedCurrencies: () => [
      getCryptoCurrencyById("bitcoin"),
      getCryptoCurrencyById("ethereum"),
    ],
  };
});

function renderAddAccountTool() {
  return render(
    <Routes>
      <Route path="/settings/*" element={<SettingsRoute legacySettings={null} />} />
    </Routes>,
    {
      initialRoute: "/settings/debug/addAccount",
      initialState: {
        ...withFlagOverrides({ newSettings: { enabled: true } }),
        settings: { ...SETTINGS_INITIAL_STATE, developerMode: true },
      },
    },
  );
}

async function chooseCurrency(user: ReturnType<typeof renderAddAccountTool>["user"], name: string) {
  await user.click(screen.getByRole("combobox", { name: "Currency" }));
  fireEvent.click(await screen.findByRole("option", { name }));
}

describe("Add Account tool of the Debug section", () => {
  it("opens without a flow", () => {
    renderAddAccountTool();

    expect(screen.getByTestId("add-account-tool")).toBeVisible();
    expect(screen.queryByTestId("mock-add-account")).not.toBeInTheDocument();
  });

  it("mounts the flow of the chosen currency as a debug run", async () => {
    const { user } = renderAddAccountTool();

    await chooseCurrency(user, "Bitcoin");

    expect(await screen.findByText("Bitcoin from debug")).toBeVisible();
  });

  it("keeps the flow of a newly chosen currency when it replaces another", async () => {
    const { user } = renderAddAccountTool();
    await chooseCurrency(user, "Bitcoin");
    await screen.findByText("Bitcoin from debug");

    await chooseCurrency(user, "Ethereum");

    expect(await screen.findByText("Ethereum from debug")).toBeVisible();
    await waitFor(() => expect(screen.getByTestId("mock-add-account")).toBeVisible());
  });

  it("reports the number of added accounts and closes the flow", async () => {
    const { user } = renderAddAccountTool();
    await chooseCurrency(user, "Bitcoin");

    await user.click(await screen.findByText("Add two accounts"));

    expect(screen.getByTestId("add-account-tool-added")).toHaveTextContent("Added 2 accounts");
    expect(screen.queryByTestId("mock-add-account")).not.toBeInTheDocument();
  });

  it("closes the flow when it is cancelled", async () => {
    const { user } = renderAddAccountTool();
    await chooseCurrency(user, "Bitcoin");

    await user.click(await screen.findByText("Cancel the flow"));

    expect(screen.queryByTestId("mock-add-account")).not.toBeInTheDocument();
  });

  it("closes the flow when the user leaves", async () => {
    const { user } = renderAddAccountTool();
    await chooseCurrency(user, "Bitcoin");

    await user.click(await screen.findByTestId("add-account-tool-leave"));

    expect(screen.queryByTestId("mock-add-account")).not.toBeInTheDocument();
  });
});
