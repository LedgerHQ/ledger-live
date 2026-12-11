// The UI tree is irrelevant to boot wiring and does not load under jest, so it is stubbed out.
jest.mock("~/renderer/ReactRoot", () => ({ __esModule: true, default: () => null }));
jest.mock("~/renderer/AppError", () => ({ __esModule: true, default: () => null }));
// Boot parks at its first storage read, after the synchronous wiring under test, so the rest of it
// (hydration, network) never runs.
jest.mock("~/renderer/storage", () => ({
  ...jest.requireActual("~/renderer/storage"),
  getKey: jest.fn(() => new Promise(() => {})),
}));
jest.mock("~/config/bridge-setup", () => ({
  setupCryptoAssetsStore: jest.fn(),
  setupRateLookups: jest.fn(),
}));

jest.mock("@ledgerhq/live-common/families/evm/explorerStatusTransport", () => ({
  setExplorerStatusTransport: jest.fn(),
}));
jest.mock("~/renderer/bridge", () => ({
  ...jest.requireActual("~/renderer/bridge"),
  system: { fetchExplorerStatus: jest.fn() },
}));

describe("renderer init", () => {
  beforeEach(() => {
    jest.resetModules();
  });

  it("registers the rate lookups when the renderer boots", () => {
    expect(() => require("./init")).not.toThrow();
    const { setupRateLookups } = require("~/config/bridge-setup");

    expect(setupRateLookups).toHaveBeenCalledTimes(1);
  });

  it("routes the explorer status transport through the main process when the renderer boots", async () => {
    expect(() => require("./init")).not.toThrow();
    const {
      setExplorerStatusTransport,
    } = require("@ledgerhq/live-common/families/evm/explorerStatusTransport");
    const { system } = require("~/renderer/bridge");
    jest.mocked(system.fetchExplorerStatus).mockResolvedValue(403);

    expect(setExplorerStatusTransport).toHaveBeenCalledTimes(1);
    const [transport] = setExplorerStatusTransport.mock.calls[0];
    await expect(transport("https://explorer.test/api")).resolves.toBe(403);
    expect(system.fetchExplorerStatus).toHaveBeenCalledWith("https://explorer.test/api");
  });
});
