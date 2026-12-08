import userEvent from "@testing-library/user-event";
import { render, screen } from "@support/jest/devtools/web";
import { DevTools } from "./DevTools";
import { resetSessionToolLayout } from "../hooks/useSessionToolLayout";
import { evaluatedToolIds, everyToolConfig, toolsWithoutSourceDir } from "../../jest/lazyContract";

// Real registry and real tool packages on purpose: only a real `loader` proves a tool stays lazy.
// Each test file gets its own Jest module registry, so `evaluatedToolIds()` starts empty here.
const ENV_TOOL_BUTTON = { name: /Environment variables/ };

beforeEach(() => {
  localStorage.clear();
  resetSessionToolLayout();
});

describe("DevTools (web) — lazy loading of the real tools", () => {
  it("finds the source folder of every registered tool, which the checks below rely on", () => {
    expect(toolsWithoutSourceDir()).toEqual([]);
  });

  it("imports no tool while the whole catalog is listed, searched and browsed", async () => {
    const user = userEvent.setup();
    render(<DevTools config={everyToolConfig()} />);

    await user.click(screen.getByRole("radio", { name: "Grid" }));
    for (const tab of screen.getAllByRole("radio")) {
      await user.click(tab);
    }
    await user.type(screen.getByTestId("devtools-search"), "a");

    expect(screen.getAllByRole("listitem").length).toBeGreaterThan(1);
    expect(evaluatedToolIds()).toEqual([]);
  });

  it("imports a tool only when it is opened, and none of the others", async () => {
    const user = userEvent.setup();
    render(<DevTools config={everyToolConfig()} />);
    expect(evaluatedToolIds()).toEqual([]);

    await user.type(screen.getByTestId("devtools-search"), "Environment variables");
    await user.click(screen.getByRole("button", ENV_TOOL_BUTTON));

    expect(await screen.findByText("LAZY_CONTRACT_VAR")).toBeVisible();
    expect(evaluatedToolIds()).toEqual(["env"]);
  });

  it("imports only the tool given as initialToolId", async () => {
    render(<DevTools config={everyToolConfig()} initialToolId="env" />);

    expect(
      await screen.findByRole("heading", { level: 1, name: /Environment variables/ }),
    ).toBeVisible();
    expect(evaluatedToolIds()).toEqual(["env"]);
  });
});
