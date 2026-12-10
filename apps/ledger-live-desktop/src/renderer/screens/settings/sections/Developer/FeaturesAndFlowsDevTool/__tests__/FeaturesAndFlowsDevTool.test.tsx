import React from "react";
import { render, screen } from "tests/testSetup";
import FeaturesAndFlowsDevTool from "..";
import { ReleaseToursDevToolContent } from "../ReleaseToursDevToolContent";
import { t } from "~/renderer/i18n/init";

const copy = {
  description: t("settings.developer.featuresAndFlowsDevTool.description"),
  productTour: t("settings.developer.featuresAndFlowsDevTool.productTour.title"),
  recover: t("settings.developer.featuresAndFlowsDevTool.recover.title"),
  show: t("settings.developer.show"),
  hide: t("settings.developer.hide"),
  openProductTour: t("settings.developer.featuresAndFlowsDevTool.productTour.open"),
};

describe("FeaturesAndFlowsDevTool", () => {
  it("should show only its description when collapsed", () => {
    render(<FeaturesAndFlowsDevTool />);

    expect(screen.getByText(copy.description)).toBeVisible();
    expect(screen.queryByText(copy.productTour)).not.toBeInTheDocument();
    expect(screen.queryByText(copy.recover)).not.toBeInTheDocument();
  });

  it("should show the release tours then the Recover states when expanded, and hide them again", async () => {
    const { user } = render(<FeaturesAndFlowsDevTool />);

    await user.click(screen.getByRole("button", { name: copy.show }));

    const sectionTitles = [copy.productTour, "Q2 Tour", "Q3 Tour", copy.recover].map(title =>
      screen.getByText(title, { selector: "span.body-2-semi-bold" }),
    );
    sectionTitles.reduce((previous, next) => {
      expect(previous.compareDocumentPosition(next)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
      return next;
    });

    await user.click(screen.getByRole("button", { name: copy.hide }));

    expect(screen.queryByText("Q2 Tour")).not.toBeInTheDocument();
    expect(screen.queryByText(copy.recover)).not.toBeInTheDocument();
  });
});

describe("ReleaseToursDevToolContent", () => {
  it("should show the product, Q2 and Q3 tours without the Recover states", () => {
    render(<ReleaseToursDevToolContent expanded />);

    expect(screen.getByRole("button", { name: copy.openProductTour })).toBeVisible();
    expect(screen.getByText("Q2 Tour")).toBeVisible();
    expect(screen.getByText("Q3 Tour")).toBeVisible();
    expect(screen.queryByText(copy.recover)).not.toBeInTheDocument();
  });

  it("should show no tour when collapsed", () => {
    render(<ReleaseToursDevToolContent expanded={false} />);

    expect(screen.queryByText("Q2 Tour")).not.toBeInTheDocument();
  });
});
