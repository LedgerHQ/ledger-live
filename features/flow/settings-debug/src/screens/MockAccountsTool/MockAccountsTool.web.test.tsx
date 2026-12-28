import React from "react";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createFakeMockAccountsToolPort } from "../../testing/fakeSettingsDebugPort";
import { I18nWrapper } from "../../testing/i18nWrapper";
import { describeMockAccountsTool } from "../../testing/mockAccountsToolScenarios";
import { MockAccountsTool } from "./MockAccountsTool";
import { MOCK_ACCOUNTS_TOOL_TEST_IDS as TEST_IDS } from "./mockAccountsToolTestIds";

describeMockAccountsTool({
  platform: "desktop",
  render: ui => void render(ui),
  press: testID => userEvent.click(screen.getByTestId(testID)),
  pressRowButton: testID => userEvent.click(within(screen.getByTestId(testID)).getByRole("button")),
  type: (testID, text) => userEvent.type(screen.getByTestId(testID), text),
  findByText: text => screen.findByText(text),
  findByTestId: testID => screen.findByTestId(testID),
  getByTestId: testID => screen.getByTestId(testID),
  queryByTestId: testID => screen.queryByTestId(testID),
});

describe("MockAccountsTool on desktop (web-only)", () => {
  it.each([
    ["loading", { count: 0, isLoading: true }],
    ["empty", { count: 0, isLoading: false }],
  ])("should disable the stocks preset while %s", (_, stockAccounts) => {
    render(
      <I18nWrapper>
        <MockAccountsTool port={createFakeMockAccountsToolPort({ stockAccounts })} />
      </I18nWrapper>,
    );

    expect(
      within(screen.getByTestId(TEST_IDS.preset("stocks"))).getByRole("button"),
    ).toBeDisabled();
  });
});
