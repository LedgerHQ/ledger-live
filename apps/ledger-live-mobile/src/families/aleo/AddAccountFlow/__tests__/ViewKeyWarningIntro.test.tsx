import React from "react";
import { track } from "@shared/analytics";
import { render, screen } from "@tests/test-renderer";
import { NEW_ADD_ACCOUNT_FLOW } from "~/analytics/addAccountFlow";
import ViewKeyWarningIntro from "../ViewKeyWarningIntro";

const mockTrackScreen = jest.fn();

jest.mock("@shared/analytics", () => ({
  ...jest.requireActual("@shared/analytics"),
  track: jest.fn(),
}));

jest.mock("@shared/analytics-react", () => ({
  ...jest.requireActual("@shared/analytics-react"),
  TrackScreen: (props: unknown) => {
    mockTrackScreen(props);
    return null;
  },
}));

function setup() {
  const onAllow = jest.fn();
  const onCancel = jest.fn();
  const rendered = render(<ViewKeyWarningIntro onAllow={onAllow} onCancel={onCancel} />);
  return { ...rendered, onAllow, onCancel };
}

describe("ViewKeyWarningIntro", () => {
  beforeEach(() => {
    jest.mocked(track).mockReset();
    mockTrackScreen.mockReset();
  });

  it("tracks the view key warning page as the new add account flow", () => {
    setup();

    expect(mockTrackScreen).toHaveBeenCalledWith(
      expect.objectContaining({
        category: "AleoAddAccountFlow",
        name: "View key warning",
        addAccountFlow: NEW_ADD_ACCOUNT_FLOW,
      }),
    );
  });

  it("tracks the click and allows the flow to continue", async () => {
    const { user, onAllow } = setup();

    await user.press(screen.getByTestId("aleo-view-key-warning-allow-button"));

    expect(track).toHaveBeenCalledWith("AleoAddAccountViewKeyWarningContinue", {
      addAccountFlow: NEW_ADD_ACCOUNT_FLOW,
    });
    expect(onAllow).toHaveBeenCalledTimes(1);
  });

  it("tracks the click and cancels the flow", async () => {
    const { user, onCancel } = setup();

    await user.press(screen.getByTestId("aleo-view-key-warning-cancel-button"));

    expect(track).toHaveBeenCalledWith("AleoAddAccountViewKeyWarningCancel", {
      addAccountFlow: NEW_ADD_ACCOUNT_FLOW,
    });
    expect(onCancel).toHaveBeenCalledTimes(1);
  });
});
