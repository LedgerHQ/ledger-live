import React from "react";
import { render, screen } from "@tests/test-renderer";
import { i18n } from "~/context/Locale";
import PrivacyPolicyLink from "../PrivacyPolicyLink";

const [disclaimer, privacyPolicyLabel] = i18n
  .t("analyticsConsent.privacyPolicy")
  .split(/<\/?PrivacyPolicy>/);

describe("PrivacyPolicyLink", () => {
  it("should render the privacy policy disclaimer with an inline link", () => {
    render(<PrivacyPolicyLink onPrivacyPolicyPress={jest.fn()} />);

    expect(screen.getByText(disclaimer.trim(), { exact: false })).toBeVisible();
    expect(screen.getByRole("link", { name: privacyPolicyLabel })).toBeVisible();
  });

  it("should call onPrivacyPolicyPress when the privacy policy link is pressed", async () => {
    const onPrivacyPolicyPress = jest.fn();
    const { user } = render(<PrivacyPolicyLink onPrivacyPolicyPress={onPrivacyPolicyPress} />);

    await user.press(screen.getByRole("link", { name: privacyPolicyLabel }));

    expect(onPrivacyPolicyPress).toHaveBeenCalledTimes(1);
  });
});
