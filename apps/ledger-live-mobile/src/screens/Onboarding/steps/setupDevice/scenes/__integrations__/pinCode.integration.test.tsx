import React from "react";
import { render, screen } from "@tests/test-renderer";
import { i18n } from "~/context/Locale";
import PinCodeScene from "../PinCode";

const SWITCH_LABEL = i18n.t("onboarding.stepSetupDevice.pinCode.checkboxDesc");

describe("the PIN code confirmation switch", () => {
  it("is named after its label", () => {
    render(<PinCodeScene.Next onNext={jest.fn()} />);

    expect(screen.getByTestId("onboarding-pinCode-switch")).toHaveAccessibleName(SWITCH_LABEL);
  });

  // The switch already announces the label, so VoiceOver would read it twice otherwise.
  it("keeps the visible label out of the accessibility tree", () => {
    render(<PinCodeScene.Next onNext={jest.fn()} />);

    expect(screen.getByText(SWITCH_LABEL)).toHaveProp("accessible", false);
    expect(screen.getByText(SWITCH_LABEL)).toHaveProp("importantForAccessibility", "no");
  });
});
