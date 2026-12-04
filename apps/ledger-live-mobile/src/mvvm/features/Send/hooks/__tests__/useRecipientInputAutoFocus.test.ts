import { renderHook } from "@testing-library/react-native";
import type { TextInput } from "react-native";
import { useRecipientInputFocus } from "../../context/RecipientInputFocusContext";
import { useRecipientInputAutoFocus } from "../useRecipientInputAutoFocus";

jest.mock("../../context/RecipientInputFocusContext");

const mockedUseRecipientInputFocus = jest.mocked(useRecipientInputFocus);

function mockDecision(shouldFocusRecipientInput: boolean) {
  mockedUseRecipientInputFocus.mockReturnValue({
    shouldFocusRecipientInput,
    isRecipientInputFocusSettled: true,
    settleRecipientInputFocus: jest.fn(),
  });
}

function renderAutoFocus(isRecipientStep: boolean) {
  const focus = jest.fn();
  const rendered = renderHook(
    ({ isRecipientStep }: { isRecipientStep: boolean }) =>
      useRecipientInputAutoFocus(isRecipientStep),
    { initialProps: { isRecipientStep } },
  );
  rendered.result.current.current = { focus } as unknown as TextInput;
  return { focus, ...rendered };
}

describe("useRecipientInputAutoFocus", () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  it("does not focus synchronously when the recipient step settled on focusing", () => {
    mockDecision(true);

    const { focus } = renderAutoFocus(true);

    expect(focus).not.toHaveBeenCalled();
  });

  it("focuses the address input once after the next frame when the recipient step settled on focusing", () => {
    mockDecision(true);

    const { focus } = renderAutoFocus(true);
    jest.runOnlyPendingTimers();

    expect(focus).toHaveBeenCalledTimes(1);
  });

  it("focuses the address input once when the decision flips to true", () => {
    mockDecision(false);

    const { focus, rerender } = renderAutoFocus(true);
    mockDecision(true);
    rerender({ isRecipientStep: true });
    jest.runOnlyPendingTimers();

    expect(focus).toHaveBeenCalledTimes(1);
  });

  it("does not focus when unmounted before the next frame", () => {
    mockDecision(true);

    const { focus, unmount } = renderAutoFocus(true);
    unmount();
    jest.runOnlyPendingTimers();

    expect(focus).not.toHaveBeenCalled();
  });

  it("leaves the keyboard alone while the decision is false", () => {
    mockDecision(false);

    const { focus, rerender } = renderAutoFocus(false);
    rerender({ isRecipientStep: true });
    jest.runOnlyPendingTimers();

    expect(focus).not.toHaveBeenCalled();
  });

  it("does not focus while another step owns the header", () => {
    mockDecision(false);

    const { focus, rerender } = renderAutoFocus(false);
    mockDecision(true);
    rerender({ isRecipientStep: false });
    jest.runOnlyPendingTimers();

    expect(focus).not.toHaveBeenCalled();
  });

  it("focuses again once after the next frame when navigating back to the recipient step", () => {
    mockDecision(true);

    const { focus, rerender } = renderAutoFocus(true);
    jest.runOnlyPendingTimers();
    rerender({ isRecipientStep: false });
    rerender({ isRecipientStep: true });

    expect(focus).toHaveBeenCalledTimes(1);

    jest.runOnlyPendingTimers();

    expect(focus).toHaveBeenCalledTimes(2);
  });
});
