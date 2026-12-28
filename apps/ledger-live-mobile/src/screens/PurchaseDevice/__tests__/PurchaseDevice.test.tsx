import React from "react";
import WebView, { type WebViewMessageEvent, type WebViewProps } from "react-native-webview";
import { act, render } from "@tests/test-renderer";
import {
  hasCompletedOnboardingSelector,
  onboardingCompletionDateSelector,
  readOnlyModeEnabledSelector,
} from "~/reducers/settings";
import PurchaseDevice from "../index";

let capturedOnMessage: WebViewProps["onMessage"];

const createMessageEvent = (payload: unknown): WebViewMessageEvent =>
  ({
    nativeEvent: {
      data: JSON.stringify(payload),
    },
  }) as WebViewMessageEvent;

describe("PurchaseDevice", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    capturedOnMessage = undefined;
    (WebView as unknown as jest.Mock).mockImplementation((props: WebViewProps) => {
      capturedOnMessage = props.onMessage;
      return null;
    });
  });

  it("should keep readOnlyMode disabled and preserve onboardingCompletionDate when a paired user completes an order", () => {
    const initialCompletionDate = "2025-01-01T00:00:00.000Z";

    const { store } = render(<PurchaseDevice />, {
      overrideInitialState: state => ({
        ...state,
        settings: {
          ...state.settings,
          readOnlyModeEnabled: false,
          hasCompletedOnboarding: true,
          onboardingCompletionDate: initialCompletionDate,
        },
      }),
    });

    expect(capturedOnMessage).toBeDefined();

    act(() => {
      capturedOnMessage?.(createMessageEvent({ type: "ledgerLiveOrderSuccess" }));
    });

    expect(readOnlyModeEnabledSelector(store.getState())).toBe(false);
    expect(hasCompletedOnboardingSelector(store.getState())).toBe(true);
    expect(onboardingCompletionDateSelector(store.getState())).toBe(initialCompletionDate);
  });

  it("should complete onboarding and keep readOnlyMode enabled when an onboarding user completes an order", () => {
    const { store } = render(<PurchaseDevice />, {
      overrideInitialState: state => ({
        ...state,
        settings: {
          ...state.settings,
          readOnlyModeEnabled: true,
          hasCompletedOnboarding: false,
          onboardingCompletionDate: null,
        },
      }),
    });

    expect(capturedOnMessage).toBeDefined();

    act(() => {
      capturedOnMessage?.(createMessageEvent({ type: "ledgerLiveOrderSuccess" }));
    });

    expect(readOnlyModeEnabledSelector(store.getState())).toBe(true);
    expect(hasCompletedOnboardingSelector(store.getState())).toBe(true);
    expect(onboardingCompletionDateSelector(store.getState())).not.toBeNull();
  });

  it("should not change readOnlyMode or onboarding state when an order fails", () => {
    const { store } = render(<PurchaseDevice />, {
      overrideInitialState: state => ({
        ...state,
        settings: {
          ...state.settings,
          readOnlyModeEnabled: true,
          hasCompletedOnboarding: false,
          onboardingCompletionDate: null,
        },
      }),
    });

    expect(capturedOnMessage).toBeDefined();

    act(() => {
      capturedOnMessage?.(createMessageEvent({ type: "ledgerLiveOrderFail" }));
    });

    expect(readOnlyModeEnabledSelector(store.getState())).toBe(true);
    expect(hasCompletedOnboardingSelector(store.getState())).toBe(false);
    expect(onboardingCompletionDateSelector(store.getState())).toBeNull();
  });
});
