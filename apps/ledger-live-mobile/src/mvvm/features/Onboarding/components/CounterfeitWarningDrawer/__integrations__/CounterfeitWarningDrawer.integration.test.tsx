import { track } from "@shared/analytics";
import React from "react";
import { Linking } from "react-native";
import { DeviceModelId } from "@ledgerhq/devices";
import { render, screen, waitFor } from "@tests/test-renderer";
import { urls } from "~/utils/urls";
import { i18n } from "~/context/Locale";
import CounterfeitWarningDrawer from "..";
import { COUNTERFEIT_WARNING_BUTTON, COUNTERFEIT_WARNING_PAGE } from "../analytics";

const primaryCta = i18n.t("onboarding.counterfeitWarning.cta.primary");
const secondaryCta = i18n.t("onboarding.counterfeitWarning.cta.secondary");

const analyticsPayload = {
  deviceModelId: DeviceModelId.nanoX,
  flow: "Onboarding",
};

const renderDrawer = (isOpen = true) => {
  const onProceed = jest.fn();
  const onDismiss = jest.fn();

  const view = render(
    <CounterfeitWarningDrawer
      isOpen={isOpen}
      deviceModelId={DeviceModelId.nanoX}
      onProceed={onProceed}
      onDismiss={onDismiss}
    />,
  );

  return { ...view, onProceed, onDismiss };
};

describe("CounterfeitWarningDrawer Integration", () => {
  let openURLSpy: jest.SpiedFunction<typeof Linking.openURL>;

  beforeEach(() => {
    jest.clearAllMocks();
    openURLSpy = jest.spyOn(Linking, "openURL").mockImplementation(async () => undefined);
  });

  afterEach(() => {
    openURLSpy.mockRestore();
  });

  describe("rendering", () => {
    it("should render when isOpen is true", async () => {
      renderDrawer(true);

      await waitFor(() => {
        expect(screen.getByText(i18n.t("onboarding.counterfeitWarning.title"))).toBeVisible();
      });
    });

    it("should not track page_viewed when isOpen is false", () => {
      renderDrawer(false);
      expect(track).not.toHaveBeenCalledWith("page_viewed", expect.anything());
    });
  });

  describe("user interactions", () => {
    it("should track page_viewed once and handle primary CTA", async () => {
      const { user, onProceed } = renderDrawer(true);

      await waitFor(() => {
        expect(screen.getByText(primaryCta)).toBeVisible();
      });
      expect(track).toHaveBeenCalledWith("page_viewed", {
        ...analyticsPayload,
        page: COUNTERFEIT_WARNING_PAGE,
      });

      await user.press(screen.getByText(primaryCta));
      expect(track).toHaveBeenCalledWith("button_clicked", {
        ...analyticsPayload,
        button: COUNTERFEIT_WARNING_BUTTON.continueSetup,
        page: COUNTERFEIT_WARNING_PAGE,
      });
      expect(onProceed).toHaveBeenCalledTimes(1);
    });

    it("should open the genuine check URL and track learn more on secondary CTA", async () => {
      const { user } = renderDrawer(true);

      await waitFor(() => {
        expect(screen.getByText(secondaryCta)).toBeVisible();
      });

      await user.press(screen.getByText(secondaryCta));
      expect(track).toHaveBeenCalledWith("button_clicked", {
        ...analyticsPayload,
        button: COUNTERFEIT_WARNING_BUTTON.learnMore,
        page: COUNTERFEIT_WARNING_PAGE,
      });
      expect(openURLSpy).toHaveBeenCalledWith(urls.genuineCheck.learnMore);
    });
  });
});
