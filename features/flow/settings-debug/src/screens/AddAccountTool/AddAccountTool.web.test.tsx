import React, { useEffect } from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createFakeAddAccountToolPort } from "../../testing/fakeSettingsDebugPort";
import { I18nWrapper } from "../../testing/i18nWrapper";
import { AddAccountTool } from "./AddAccountTool";
import type { AddAccountToolFlowProps } from "./AddAccountTool.types";
import { ADD_ACCOUNT_TOOL_TEST_IDS as TEST_IDS } from "./addAccountToolTestIds";

function FakeFlow({ currencyId, onComplete, onCancel }: AddAccountToolFlowProps) {
  useEffect(
    () => () => {
      queueMicrotask(onCancel);
    },
    [onCancel],
  );
  return (
    <div data-testid="fake-flow">
      <span>{`flow of ${currencyId}`}</span>
      <button onClick={() => onComplete(2)}>Complete</button>
      <button onClick={onCancel}>Cancel</button>
    </div>
  );
}

function setup() {
  const user = userEvent.setup();
  render(
    <I18nWrapper>
      <AddAccountTool
        port={createFakeAddAccountToolPort()}
        renderFlow={flow => <FakeFlow {...flow} />}
      />
    </I18nWrapper>,
  );
  return user;
}

async function chooseCurrency(user: ReturnType<typeof userEvent.setup>, name: string) {
  await user.click(screen.getByRole("option", { name }));
}

describe("the Add Account tool", () => {
  it("offers the currencies of its port and mounts no flow", () => {
    setup();

    expect(screen.getByTestId(TEST_IDS.screen)).toBeTruthy();
    expect(screen.getAllByRole("option").map(option => option.textContent)).toEqual([
      "Bitcoin",
      "Ethereum",
    ]);
    expect(screen.queryByTestId("fake-flow")).toBeNull();
    expect(screen.queryByTestId(TEST_IDS.leave)).toBeNull();
  });

  it("mounts the flow of the chosen currency", async () => {
    const user = setup();

    await chooseCurrency(user, "Bitcoin");

    expect(screen.getByText("flow of bitcoin")).toBeTruthy();
    expect(screen.getByTestId(TEST_IDS.leave)).toBeTruthy();
  });

  it("mounts the flow of another currency in place of the first", async () => {
    const user = setup();
    await chooseCurrency(user, "Bitcoin");

    await chooseCurrency(user, "Ethereum");

    expect(screen.getByText("flow of ethereum")).toBeTruthy();
    expect(screen.queryByText("flow of bitcoin")).toBeNull();
  });

  it("shows how many accounts the flow added and closes it", async () => {
    const user = setup();
    await chooseCurrency(user, "Bitcoin");

    await user.click(screen.getByText("Complete"));

    expect(screen.getByTestId(TEST_IDS.added).textContent).toBe("Added 2 accounts");
    expect(screen.queryByTestId("fake-flow")).toBeNull();
  });

  it("forgets the previous count when another currency is chosen", async () => {
    const user = setup();
    await chooseCurrency(user, "Bitcoin");
    await user.click(screen.getByText("Complete"));

    await chooseCurrency(user, "Ethereum");

    expect(screen.queryByTestId(TEST_IDS.added)).toBeNull();
  });

  it("closes the flow when it is cancelled", async () => {
    const user = setup();
    await chooseCurrency(user, "Bitcoin");

    await user.click(screen.getByText("Cancel"));

    expect(screen.queryByTestId("fake-flow")).toBeNull();
  });

  it("closes the flow when the user leaves", async () => {
    const user = setup();
    await chooseCurrency(user, "Bitcoin");

    await user.click(screen.getByTestId(TEST_IDS.leave));

    expect(screen.queryByTestId("fake-flow")).toBeNull();
  });
});
