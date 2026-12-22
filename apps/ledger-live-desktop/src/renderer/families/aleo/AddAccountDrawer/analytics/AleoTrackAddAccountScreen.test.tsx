import React from "react";
import { render } from "tests/testSetup";
import { LEGACY_ADD_ACCOUNT_FLOW, NEW_ADD_ACCOUNT_FLOW } from "~/renderer/analytics/addAccountFlow";
import { AddAccountFlowKindProvider } from "LLD/features/AddAccountDrawer/analytics/AddAccountFlowKind";
import { AleoTrackAddAccountScreen } from "./AleoTrackAddAccountScreen";
import { ALEO_ADD_ACCOUNT_PAGE_NAME } from "./addAccount.types";

const mockTrackScreen = jest.fn();

jest.mock("@shared/analytics-react", () => ({
  ...jest.requireActual("@shared/analytics-react"),
  TrackScreen: (props: unknown) => {
    mockTrackScreen(props);
    return null;
  },
}));

const viewKeyWarning = (
  <AleoTrackAddAccountScreen
    page={ALEO_ADD_ACCOUNT_PAGE_NAME.VIEW_KEY_WARNING}
    source="Accounts"
    flow="Add account"
  />
);

describe("AleoTrackAddAccountScreen", () => {
  beforeEach(() => mockTrackScreen.mockReset());

  it("tracks the screen as the legacy flow outside the executor", () => {
    render(viewKeyWarning);

    expect(mockTrackScreen).toHaveBeenCalledWith(
      expect.objectContaining({
        category: ALEO_ADD_ACCOUNT_PAGE_NAME.VIEW_KEY_WARNING,
        addAccountFlow: LEGACY_ADD_ACCOUNT_FLOW,
      }),
    );
  });

  it("tracks the screen as the new flow when it runs on the executor", () => {
    render(
      <AddAccountFlowKindProvider value={NEW_ADD_ACCOUNT_FLOW}>
        {viewKeyWarning}
      </AddAccountFlowKindProvider>,
    );

    expect(mockTrackScreen).toHaveBeenCalledWith(
      expect.objectContaining({
        category: ALEO_ADD_ACCOUNT_PAGE_NAME.VIEW_KEY_WARNING,
        addAccountFlow: NEW_ADD_ACCOUNT_FLOW,
      }),
    );
  });
});
