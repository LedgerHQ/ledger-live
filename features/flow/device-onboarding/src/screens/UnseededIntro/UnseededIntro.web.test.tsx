import React from "react";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { DeviceModelId } from "@ledgerhq/device-management-kit";
import { I18nTestProvider } from "@shared/i18n/testing";
import type { FunnelProps } from "@features/platform-device-onboarding-analytics";
import { createFakePorts } from "../../__tests__/fakePorts";
import { DeviceOnboardingFlowPortsProvider } from "../../hooks/DeviceOnboardingFlowPortsProvider";
import type { CounterfeitWarningSlotProps } from "../../model/ports";
import { unseededIntroKaraokeTestIds } from "../../testIds";
import { UnseededIntroScreen } from "./UnseededIntro";

jest.mock("@shared/analytics", () => ({
  ...jest.requireActual("@shared/analytics"),
  track: jest.fn(),
}));

const PHRASE_READING_MS = 2200;

const copy = {
  deviceOnboarding: {
    karaoke: {
      clickToContinue: "Click to continue",
      intro: {
        takeControl: "Your Ledger device is connected.",
        keysStayWithYou: "Now, let’s make it yours.",
        nothingMoves: "First, a quick Genuine Check.",
        setUp: "It cryptographically verifies your Ledger OS™ authenticity.",
        cta: "Start Genuine Check",
      },
    },
    checks: {
      close: "Close",
    },
  },
};

beforeEach(() => {
  jest.useFakeTimers();
  jest.spyOn(console, "warn").mockImplementation(() => {});
});

afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

function FakeCounterfeitWarning({ isOpen, onProceed, onDismiss }: CounterfeitWarningSlotProps) {
  if (!isOpen) return null;
  return (
    <div>
      counterfeit-warning
      <button onClick={onProceed}>proceed</button>
      <button onClick={onDismiss}>dismiss</button>
    </div>
  );
}

const ports = createFakePorts({
  renderCounterfeitWarning: props => <FakeCounterfeitWarning {...props} />,
});

function renderIntro({
  deviceModelId = DeviceModelId.NANO_X,
  counterfeitWarningEnabled = false,
  touchscreenCounterfeitWarningEnabled = false,
  suspendSheets = false,
  withClose = false,
  funnelProps = null,
}: {
  deviceModelId?: DeviceModelId;
  counterfeitWarningEnabled?: boolean;
  touchscreenCounterfeitWarningEnabled?: boolean;
  suspendSheets?: boolean;
  withClose?: boolean;
  funnelProps?: FunnelProps | null;
} = {}) {
  const onFinish = jest.fn(() => true);
  const onClose = jest.fn();
  const view = (suspend: boolean) => (
    <I18nTestProvider resources={{ en: { translation: copy } }}>
      <DeviceOnboardingFlowPortsProvider ports={{ ...ports, touchscreenCounterfeitWarningEnabled }}>
        <UnseededIntroScreen
          deviceModelId={deviceModelId}
          counterfeitWarningEnabled={counterfeitWarningEnabled}
          funnelProps={funnelProps}
          suspendSheets={suspend}
          onFinish={onFinish}
          onClose={withClose ? onClose : undefined}
        />
      </DeviceOnboardingFlowPortsProvider>
    </I18nTestProvider>
  );
  const { rerender } = render(view(suspendSheets));
  return { onFinish, onClose, setSuspended: (suspend: boolean) => rerender(view(suspend)) };
}

function clickAction() {
  for (let phrase = 1; phrase <= 3; phrase++) {
    act(() => void jest.advanceTimersByTime(PHRASE_READING_MS));
  }
  fireEvent.click(screen.getByTestId(unseededIntroKaraokeTestIds.action));
}

describe("UnseededIntroScreen (web)", () => {
  it("should show the phrases one by one, then finish on the button", () => {
    const { onFinish } = renderIntro();

    expect(screen.getByText("Your Ledger device is connected.")).toBeVisible();
    expect(screen.queryByTestId(unseededIntroKaraokeTestIds.action)).toBeNull();

    for (let phrase = 1; phrase <= 3; phrase++) {
      act(() => void jest.advanceTimersByTime(PHRASE_READING_MS));
    }

    expect(
      screen.getByText("It cryptographically verifies your Ledger OS™ authenticity."),
    ).toBeVisible();
    fireEvent.click(screen.getByTestId(unseededIntroKaraokeTestIds.action));

    expect(onFinish).toHaveBeenCalledTimes(1);
  });

  it("should show the counterfeit warning only to a legacy Nano, as on native", () => {
    const { onFinish } = renderIntro({
      deviceModelId: DeviceModelId.STAX,
      counterfeitWarningEnabled: true,
    });

    clickAction();

    expect(screen.queryByText("counterfeit-warning")).toBeNull();
    expect(onFinish).toHaveBeenCalledTimes(1);
  });

  it("should show the counterfeit warning to a touchscreen device on its own flag", () => {
    const { onFinish } = renderIntro({
      deviceModelId: DeviceModelId.STAX,
      touchscreenCounterfeitWarningEnabled: true,
    });

    clickAction();

    expect(screen.getByText("counterfeit-warning")).toBeVisible();
    expect(onFinish).not.toHaveBeenCalled();
  });

  it("should not show the touchscreen warning to a legacy Nano", () => {
    const { onFinish } = renderIntro({ touchscreenCounterfeitWarningEnabled: true });

    clickAction();

    expect(screen.queryByText("counterfeit-warning")).toBeNull();
    expect(onFinish).toHaveBeenCalledTimes(1);
  });

  it("should show the counterfeit warning before it goes on", () => {
    const { onFinish } = renderIntro({ counterfeitWarningEnabled: true });

    clickAction();

    expect(screen.getByText("counterfeit-warning")).toBeVisible();
    expect(onFinish).not.toHaveBeenCalled();

    fireEvent.click(screen.getByText("proceed"));

    expect(onFinish).toHaveBeenCalledTimes(1);
    expect(screen.queryByText("counterfeit-warning")).toBeNull();
  });

  it("should stay on the intro when the warning is dismissed", () => {
    const { onFinish } = renderIntro({ counterfeitWarningEnabled: true });

    clickAction();
    fireEvent.click(screen.getByText("dismiss"));

    expect(screen.queryByText("counterfeit-warning")).toBeNull();
    expect(onFinish).not.toHaveBeenCalled();
  });

  it("should quit from the close button while the intro is shown", () => {
    const { onClose, onFinish } = renderIntro({ withClose: true });

    fireEvent.click(screen.getByTestId(unseededIntroKaraokeTestIds.close));

    expect(onClose).toHaveBeenCalledTimes(1);
    expect(onFinish).not.toHaveBeenCalled();
  });

  it("should not show a close button when no quit is wired, as in previews", () => {
    renderIntro();

    expect(screen.queryByTestId(unseededIntroKaraokeTestIds.close)).toBeNull();
  });

  it("should hide the warning while another dialog is on top, then show it again", () => {
    const { setSuspended } = renderIntro({ counterfeitWarningEnabled: true });

    clickAction();
    setSuspended(true);

    expect(screen.queryByText("counterfeit-warning")).toBeNull();

    setSuspended(false);

    expect(screen.getByText("counterfeit-warning")).toBeVisible();
  });
});
