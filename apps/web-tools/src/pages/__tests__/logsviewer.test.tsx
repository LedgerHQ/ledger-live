import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import LogsViewerPage from "../logsviewer";

beforeAll(() => {
  window.matchMedia = query => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => false,
  });
});

it("reads an exported file with the logs devtool, without any connected app", async () => {
  render(<LogsViewerPage />);
  expect(screen.queryByTestId("logs-live-header")).toBeNull();

  const logs = JSON.stringify([{ type: "apdu", message: "=> e001", date: "2026-01-02" }]);
  await userEvent.upload(
    screen.getByLabelText("Import a logs file", { selector: "input" }),
    Object.assign(new File([logs], "logs.txt"), { text: async () => logs }),
  );

  const header = await screen.findByTestId("logs-imported-header");
  expect(header.textContent).toContain("logs.txt");
  expect(screen.getByRole("radio", { name: /APDUs/ })).toBeTruthy();
});
