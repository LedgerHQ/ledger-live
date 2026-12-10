import React from "react";
import type { Card } from "@braze/web-sdk";
import { render, screen } from "tests/testSetup";
import { EligibilityInspect } from "../components/EligibilityInspect";
import { t } from "~/renderer/i18n/init";

const injectDebugContentCard = jest.fn();

jest.mock("LLD/features/DynamicContent/components/BrazeProvider", () => ({
  useBraze: () => ({
    lastFetchedCards: [
      { id: "debug-ok", extras: { title: "Always eligible card" } } as unknown as Card,
    ],
    eligibilityEvaluations: [{ id: "debug-ok", requiredStates: [], result: { eligible: true } }],
    eligibilityContext: { hasFunds: false, isOnboarded: true, hasStax: false },
    injectDebugContentCard,
    prepareForIdentityTransition: () => {},
    refreshContentCards: () => Promise.resolve(),
  }),
}));

const modalCopy = (key: string, options?: Record<string, unknown>) =>
  t(`settings.developer.brazeTools.modal.${key}`, options);

describe("EligibilityInspect", () => {
  it("shows the eligibility of a fetched card", () => {
    render(<EligibilityInspect />);

    expect(screen.getByText(modalCopy("inspect.fetched", { count: 1 }))).toBeVisible();
    expect(screen.getByText(modalCopy("inspect.eligible", { count: 1 }))).toBeVisible();
    expect(screen.getByText("Always eligible card")).toBeVisible();
    expect(screen.getByText(modalCopy("inspect.eligibleStatus"))).toBeVisible();
  });

  it("injects a debug card with trimmed requiredStates", async () => {
    const { user } = render(<EligibilityInspect />);

    await user.click(screen.getByRole("button", { name: modalCopy("inspect.injectTitle") }));

    expect(injectDebugContentCard).toHaveBeenCalledWith({
      extras: { title: "Debug eligibility card", location: "portfolio", requiredStates: "hasStax" },
    });
  });
});
