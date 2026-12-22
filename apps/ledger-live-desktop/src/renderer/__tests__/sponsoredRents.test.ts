import { persistRents } from "@ledgerhq/live-common/bridge/generic-coin-framework/sponsoredRents";
import logger from "~/renderer/logger";
import { restoreSponsoredRents } from "~/renderer/sponsoredRents";
import { getKey, setKey } from "~/renderer/storage";

jest.mock("@ledgerhq/live-common/bridge/generic-coin-framework/sponsoredRents", () => ({
  persistRents: jest.fn(),
}));
jest.mock("~/renderer/storage", () => ({ getKey: jest.fn(), setKey: jest.fn() }));
jest.mock("~/renderer/logger", () => ({ critical: jest.fn() }));

describe("restoreSponsoredRents", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.mocked(persistRents).mockResolvedValue(undefined);
  });

  it("keeps the rents in the app data, under the sponsoredRents key", async () => {
    jest.mocked(getKey).mockResolvedValue([{ id: "rent" }]);

    restoreSponsoredRents();
    const storage = jest.mocked(persistRents).mock.calls[0][0];

    await expect(storage.read()).resolves.toEqual([{ id: "rent" }]);
    expect(getKey).toHaveBeenCalledWith("app", "sponsoredRents");
    storage.write([{ id: "saved" }]);
    expect(setKey).toHaveBeenCalledWith("app", "sponsoredRents", [{ id: "saved" }]);
  });

  it("reports saved rents it can't restore", async () => {
    const error = new Error("The saved rents can't be read");
    jest.mocked(persistRents).mockRejectedValue(error);

    restoreSponsoredRents();
    await new Promise(setImmediate);

    expect(logger.critical).toHaveBeenCalledWith(error);
  });
});
