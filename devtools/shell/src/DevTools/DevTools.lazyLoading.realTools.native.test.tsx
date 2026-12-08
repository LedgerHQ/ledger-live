import { renderWithNavigation, screen, userEvent } from "jest/screens";
import { DevTools } from "./DevTools";
import {
  evaluatedToolIds,
  everyToolConfig,
  nativeCategories,
  toolsWithoutSourceDir,
} from "../../jest/lazyContract";

// Real registry and real tool packages on purpose: only a real `loader` proves a tool stays lazy.
// Each test file gets its own Jest module registry, so `evaluatedToolIds()` starts empty here.
describe("DevTools (native) — lazy loading of the real tools", () => {
  it("finds the source folder of every registered tool, which the checks below rely on", () => {
    expect(toolsWithoutSourceDir()).toEqual([]);
  });

  it.each(nativeCategories())("imports no tool while the %s category is listed", async category => {
    const user = userEvent.setup();
    renderWithNavigation(<DevTools config={everyToolConfig()} />);

    await user.press(screen.getByRole("button", { name: category }));

    expect(evaluatedToolIds()).toEqual([]);
  });

  it("imports a tool only when it is opened, and none of the others", async () => {
    const user = userEvent.setup();
    renderWithNavigation(<DevTools config={everyToolConfig()} />);
    await user.press(screen.getByRole("button", { name: "Configuration" }));
    expect(evaluatedToolIds()).toEqual([]);

    await user.press(screen.getByRole("button", { name: "Environment variables" }));

    expect(await screen.findByText("LAZY_CONTRACT_VAR")).toBeOnTheScreen();
    expect(evaluatedToolIds()).toEqual(["env"]);
  });

  it("imports only the tool given as initialToolId", async () => {
    renderWithNavigation(<DevTools config={everyToolConfig()} initialToolId="env" />);

    expect(await screen.findByText("LAZY_CONTRACT_VAR")).toBeOnTheScreen();
    expect(evaluatedToolIds()).toEqual(["env"]);
  });
});
