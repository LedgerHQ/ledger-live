import React from "react";
import { render, screen } from "@tests/test-renderer";
import logReport from "~/log-report";
import { LogsToolScreen } from "./LogsToolScreen";

const mockExportLogs = jest.fn();

jest.mock("~/log-report", () => ({ __esModule: true, default: { getLogs: jest.fn() } }));
jest.mock("@ledgerhq/logs", () => ({
  ...jest.requireActual("@ledgerhq/logs"),
  listen: jest.fn(() => jest.fn()),
}));
jest.mock("~/components/useExportLogs", () => ({
  __esModule: true,
  default: () => mockExportLogs,
}));

const date = new Date(0);

describe("LogsToolScreen", () => {
  beforeEach(() => {
    jest.mocked(logReport.getLogs).mockReturnValue([
      { id: "1", type: "apdu", date, message: "first message" },
      { id: "2", type: "network", date, message: "second message", data: { status: 200 } },
    ]);
  });

  it("lists the logs and filters them by type or message", async () => {
    const { user } = render(<LogsToolScreen />);
    expect(screen.getByText("first message")).toBeOnTheScreen();
    expect(screen.getByText(/"status": 200/)).toBeOnTheScreen();

    await user.type(screen.getByPlaceholderText("Filter the logs"), "network");
    expect(screen.queryByText("first message")).not.toBeOnTheScreen();

    await user.type(screen.getByPlaceholderText("Filter the logs"), "x");
    expect(screen.getByText("No logs matching filter")).toBeOnTheScreen();
  });

  it("exports the logs", async () => {
    const { user } = render(<LogsToolScreen />);

    await user.press(screen.getByLabelText("Export logs"));

    expect(mockExportLogs).toHaveBeenCalledTimes(1);
  });
});
