import React from "react";
import { render, screen, withFlagOverrides } from "@tests/test-renderer";
import { NotificationsPromptContent } from "../NotificationsPromptContent";
import { i18n } from "~/context/Locale";
import { createNotificationsPromptFeatureFlags } from "../../testUtils";

const renderContent = (
  props: React.ComponentProps<typeof NotificationsPromptContent> = {},
  featureFlags = createNotificationsPromptFeatureFlags(),
) =>
  render(<NotificationsPromptContent {...props} />, {
    overrideInitialState: withFlagOverrides(featureFlags),
  });

describe("NotificationsPromptContent", () => {
  it("should render the new wording global push copy", () => {
    renderContent();

    expect(screen.getByText(i18n.t("notifications.prompt.title"))).toBeOnTheScreen();
    expect(screen.getByText(i18n.t("notifications.prompt.desc"))).toBeOnTheScreen();
  });

  it("should render transaction alerts copy for the transactions alerts prompt target", () => {
    renderContent({ promptTarget: "transactionsAlertsCategory" });

    expect(
      screen.getByText(i18n.t("notifications.prompt.transactionsAlerts.title")),
    ).toBeOnTheScreen();
    expect(
      screen.getByText(i18n.t("notifications.prompt.transactionsAlerts.desc")),
    ).toBeOnTheScreen();
    expect(screen.queryByText(i18n.t("notifications.prompt.title"))).not.toBeOnTheScreen();
  });
});
