import React from "react";
import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Subject } from "rxjs";
import type { LoggableEvent } from "@shared/analytics";
import { I18nWrapper } from "../../testing/i18nWrapper";
import type { WalletAppAnalyticsEvent } from "./AnalyticsConsole.types";
import { AnalyticsConsole } from "./AnalyticsConsole";

const mockEvents$ = new Subject<LoggableEvent>();

jest.mock("@shared/analytics", () => ({
  get analyticsEvents$() {
    return mockEvents$;
  },
}));

describe("AnalyticsConsole (web)", () => {
  it("renders events, filters by search and clears", async () => {
    const user = userEvent.setup();
    let emitWalletApp: ((event: WalletAppAnalyticsEvent) => void) | undefined;

    render(
      <I18nWrapper>
        <AnalyticsConsole
          subscribeWalletAppEvents={listener => {
            emitWalletApp = listener;
            return jest.fn();
          }}
        />
      </I18nWrapper>,
    );

    act(() => {
      mockEvents$.next({ eventName: "Portfolio Viewed", date: new Date("2026-01-01T10:00:00Z") });
      emitWalletApp?.({
        eventName: "Swap Clicked",
        manifestId: "swap",
        timestamp: Date.parse("2026-01-01T10:01:00Z"),
      });
    });

    expect(screen.getByText("Portfolio Viewed")).toBeInTheDocument();
    expect(screen.getByText("swap")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Toggle analytics console" }));
    await user.type(screen.getByPlaceholderText("Search events or properties..."), "Swap");
    expect(screen.queryByText("Portfolio Viewed")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Clear events" }));
    expect(screen.getByText("No events yet")).toBeInTheDocument();
  });
});
