import React from "react";
import type { Card } from "@braze/web-sdk";
import { render, screen } from "tests/testSetup";
import { EligibilityInspect } from "../components/EligibilityInspect";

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

describe("EligibilityInspect", () => {
  it("shows the eligibility of a fetched card", () => {
    render(<EligibilityInspect />);

    expect(screen.getByText("Fetched from Braze: 1")).toBeVisible();
    expect(screen.getByText("Eligible: 1")).toBeVisible();
    expect(screen.getByText("Always eligible card")).toBeVisible();
    expect(screen.getByText("eligible")).toBeVisible();
  });

  it("injects a debug card with trimmed requiredStates", async () => {
    const { user } = render(<EligibilityInspect />);

    await user.click(screen.getByRole("button", { name: "Inject into fetch cache" }));

    expect(injectDebugContentCard).toHaveBeenCalledWith({
      extras: { title: "Debug eligibility card", location: "portfolio", requiredStates: "hasStax" },
    });
  });
});
