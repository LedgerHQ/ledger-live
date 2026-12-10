import React from "react";
import { Linking } from "react-native";
import { render, screen } from "@tests/test-renderer";
import type { State } from "~/reducers/types";
import { generalTermsVersionAcceptedSelector } from "~/reducers/settings";
import { TermsOfUseUpdate } from "LLM/features/TermsOfUseUpdate";

jest.mock("@ledgerhq/lumen-ui-rnative", () => {
  const { Text, View } = require("react-native");
  return {
    ...jest.requireActual("@ledgerhq/lumen-ui-rnative"),
    BottomSheetView: View,
    BottomSheetHeader: ({ title }: { title: string }) => <Text>{title}</Text>,
  };
});

jest.mock("@shared/ui-queued-bottom-sheet", () => ({
  ...jest.requireActual("@shared/ui-queued-bottom-sheet"),
  QueuedBottomSheet: ({
    isRequestingToBeOpened,
    children,
  }: {
    isRequestingToBeOpened: boolean;
    children: React.ReactNode;
  }) => (isRequestingToBeOpened ? children : null),
}));

const acceptedTerms = (state: State): State => ({
  ...state,
  settings: { ...state.settings, generalTermsVersionAccepted: "2099-01-01" },
});

describe("TermsOfUseUpdate", () => {
  it("asks to accept the updated terms and accepts them", async () => {
    const { user, store } = render(<TermsOfUseUpdate />);

    await user.press(await screen.findByText("Continue"));

    expect(generalTermsVersionAcceptedSelector(store.getState())).toBeDefined();
    expect(screen.queryByText("Continue")).toBeNull();
  });

  it("opens the terms link", async () => {
    const openURL = jest.spyOn(Linking, "openURL").mockResolvedValue(true);
    const { user } = render(<TermsOfUseUpdate />);

    await user.press(await screen.findByText("Terms of Use"));

    expect(openURL).toHaveBeenCalledWith(expect.stringContaining("http"));
  });

  it("does not show the terms of use drawer again once the terms are accepted", () => {
    render(<TermsOfUseUpdate />, { overrideInitialState: acceptedTerms });

    expect(screen.queryByText("Terms of Use Update")).toBeNull();
    expect(screen.queryByText("Continue")).toBeNull();
    expect(screen.queryByText("Terms of Use")).toBeNull();
  });
});
