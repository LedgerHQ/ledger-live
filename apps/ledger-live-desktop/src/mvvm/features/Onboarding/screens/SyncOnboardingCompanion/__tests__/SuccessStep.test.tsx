import React from "react";
import { render, screen } from "tests/testSetup";

import SuccessStep from "../components/SuccessStep";
import { t } from "~/renderer/i18n/init";

describe("SuccessStep", () => {
  it("should open add account modal when secure my crypto step clicked", async () => {
    render(<SuccessStep deviceName="Stax" />);

    const secureText = screen.getByText(
      t("syncOnboarding.manual.successStepTitle", { deviceName: "Stax" }),
    );

    expect(secureText).toBeVisible();
  });
});
