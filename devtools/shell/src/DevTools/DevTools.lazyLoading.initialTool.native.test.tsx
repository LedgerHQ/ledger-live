import { renderWithNavigation, screen } from "jest/screens";
import { DevTools } from "./DevTools";
import { evaluatedToolIds, everyToolConfig } from "../../jest/lazyContract";

// Own file: a fresh Jest module registry, so no other test has already loaded the `env` tool.
describe("DevTools (native) — lazy loading of initialToolId", () => {
  it("imports only the tool given as initialToolId", async () => {
    expect(evaluatedToolIds()).toEqual([]);

    renderWithNavigation(<DevTools config={everyToolConfig()} initialToolId="env" />);

    expect(await screen.findByText("LAZY_CONTRACT_VAR")).toBeOnTheScreen();
    expect(evaluatedToolIds()).toEqual(["env"]);
  });
});
