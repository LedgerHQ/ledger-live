import { act, fireEvent, render, screen } from "@support/jest/devtools/native";
import { createFakeApp } from "../test/fakeApp";
import { Logs } from "./Logs";

const LOGS = [
  { type: "network", message: "GET /accounts", data: { status: 200 } },
  { type: "apdu", message: "=> e001" },
];

describe("Logs on native", () => {
  it("follows the logs of the app", async () => {
    const app = createFakeApp(LOGS);
    render(<Logs live={app.live} />);
    expect(screen.getByText("2 logs")).toBeVisible();

    act(() => app.write({ type: "a", message: "newest" }));
    expect(await screen.findByText("newest")).toBeVisible();
  });

  it("filters by type or message", () => {
    render(<Logs live={createFakeApp(LOGS).live} />);
    fireEvent.changeText(screen.getByPlaceholderText("Filter by type or message"), "APDU");

    expect(screen.getByText("=> e001")).toBeVisible();
    expect(screen.queryByText("GET /accounts")).toBeNull();
  });

  it("shows the data of a log once pressed", () => {
    render(<Logs live={createFakeApp(LOGS).live} />);
    expect(screen.queryByText(/"status": 200/)).toBeNull();
    fireEvent.press(screen.getByText("GET /accounts"));
    expect(screen.getByText(/"status": 200/)).toBeVisible();
  });

  it("stops listening while paused", () => {
    const app = createFakeApp(LOGS);
    render(<Logs live={app.live} />);
    fireEvent.press(screen.getByText("Pause"));
    expect(app.isListenedTo()).toBe(false);
    expect(screen.getByText("Paused")).toBeVisible();
  });

  it("exports with the app's own export", () => {
    const onExport = jest.fn();
    render(<Logs live={createFakeApp(LOGS).live} onExport={onExport} />);
    fireEvent.press(screen.getByText("Export logs"));
    expect(onExport).toHaveBeenCalled();
  });
});
