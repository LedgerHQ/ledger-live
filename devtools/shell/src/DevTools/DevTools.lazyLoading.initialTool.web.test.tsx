import { render, screen } from "@support/jest/devtools/web";
import { DevTools } from "./DevTools";
import { evaluatedToolIds, everyToolConfig } from "../../jest/lazyContract";

// Own file: a fresh Jest module registry, so no other test has already loaded the `env` tool.
describe("DevTools (web) — lazy loading of initialToolId", () => {
  it("imports only the tool given as initialToolId", async () => {
    expect(evaluatedToolIds()).toEqual([]);

    render(<DevTools config={everyToolConfig()} initialToolId="env" />);

    expect(await screen.findByText("LAZY_CONTRACT_VAR")).toBeVisible();
    expect(evaluatedToolIds()).toEqual(["env"]);
  });
});
