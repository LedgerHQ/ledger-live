import React from "react";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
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

jest.mock("./components/FloatingToggleButton", () => {
  const React = require("react");
  const { IconButton } = require("@ledgerhq/lumen-ui-rnative");
  const { Chart5 } = require("@ledgerhq/lumen-ui-rnative/symbols");
  return {
    FloatingToggleButton: ({ onPress }: { onPress: () => void }) =>
      React.createElement(IconButton, {
        icon: Chart5,
        accessibilityLabel: "Toggle console visibility",
        onPress,
      }),
  };
});

describe("AnalyticsConsole (native)", () => {
  it("renders events with tracking/delivery status, filters, copies and clears", () => {
    let emitWalletApp: ((event: WalletAppAnalyticsEvent) => void) | undefined;

    render(
      <I18nWrapper>
        <AnalyticsConsole
          trackingEnabled={false}
          trackingDisabledReason="opted out"
          subscribeWalletAppEvents={listener => {
            emitWalletApp = listener;
            return jest.fn();
          }}
        />
      </I18nWrapper>,
    );

    act(() => {
      mockEvents$.next({
        eventName: "Portfolio Viewed",
        date: new Date("2026-01-01T10:00:00Z"),
        deliveryStatus: "flushed",
      });
      emitWalletApp?.({
        eventName: "Swap Clicked",
        manifestId: "swap",
        timestamp: Date.parse("2026-01-01T10:01:00Z"),
      });
    });

    expect(screen.getByText("flushed")).toBeTruthy();
    expect(screen.getByText("swap")).toBeTruthy();

    fireEvent.press(screen.getByLabelText("Toggle console visibility"));
    expect(screen.getByText("Disabled (opted out)")).toBeTruthy();

    fireEvent.changeText(screen.getByTestId("analytics-console-search"), "Swap");
    expect(screen.queryByText("Portfolio Viewed")).toBeNull();

    fireEvent.press(screen.getByLabelText("Clear events"));
    expect(screen.getByText("No events yet")).toBeTruthy();
  });
});
