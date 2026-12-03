import React from "react";
import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { copyToClipboard } from "@shared/clipboard";
import { I18nWrapper } from "../../__tests__/i18nWrapper";
import { advancedLogs } from "../../__tests__/fixtures";
import { buildAdvancedLogs } from "../../logic/buildAdvancedLogs";
import { AdvancedLogsContent } from "./AdvancedLogsContent";

jest.mock("@shared/clipboard", () => ({ copyToClipboard: jest.fn() }));

const mockCopyToClipboard = jest.mocked(copyToClipboard);
const json = buildAdvancedLogs(advancedLogs);

describe("AdvancedLogsContent (Web)", () => {
  beforeEach(() => {
    mockCopyToClipboard.mockResolvedValue(true);
  });

  it("shows the logs it is given", () => {
    render(<AdvancedLogsContent logs={advancedLogs} />, { wrapper: I18nWrapper });

    expect(screen.getByTestId("account-settings-advanced-logs-json").textContent).toBe(json);
  });

  it("copies the logs and reports the result", async () => {
    const user = userEvent.setup();
    const onCopied = jest.fn();
    render(<AdvancedLogsContent logs={advancedLogs} onCopied={onCopied} />, {
      wrapper: I18nWrapper,
    });

    await user.click(screen.getByRole("button", { name: "Copy logs" }));

    expect(mockCopyToClipboard).toHaveBeenCalledWith(json);
    await waitFor(() => expect(onCopied).toHaveBeenCalledWith(true));
  });

  describe("copied feedback", () => {
    beforeEach(() => {
      jest.useFakeTimers();
    });

    afterEach(() => {
      jest.useRealTimers();
    });

    it("shows Copied after copying, then goes back to Copy logs", async () => {
      const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
      render(<AdvancedLogsContent logs={advancedLogs} />, { wrapper: I18nWrapper });

      await user.click(screen.getByRole("button", { name: "Copy logs" }));

      expect(await screen.findByRole("button", { name: "Copied" })).toBeVisible();

      act(() => jest.advanceTimersByTime(2000));

      expect(screen.getByRole("button", { name: "Copy logs" })).toBeVisible();
    });

    it("keeps Copy logs when the copy fails", async () => {
      mockCopyToClipboard.mockResolvedValue(false);
      const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
      render(<AdvancedLogsContent logs={advancedLogs} />, { wrapper: I18nWrapper });

      await user.click(screen.getByRole("button", { name: "Copy logs" }));

      await waitFor(() => expect(mockCopyToClipboard).toHaveBeenCalled());
      expect(screen.getByRole("button", { name: "Copy logs" })).toBeVisible();
    });
  });
});
