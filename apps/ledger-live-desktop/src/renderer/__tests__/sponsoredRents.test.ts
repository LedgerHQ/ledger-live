import { persistRents } from "@ledgerhq/live-common/bridge/generic-coin-framework/sponsoredRents";
import logger from "~/renderer/logger";
import { restoreSponsoredRents } from "~/renderer/sponsoredRents";
import { getKey, setKey } from "~/renderer/storage";

jest.mock("@ledgerhq/live-common/bridge/generic-coin-framework/sponsoredRents", () => ({
  persistRents: jest.fn(),
}));
jest.mock("~/renderer/storage", () => ({ getKey: jest.fn(), setKey: jest.fn() }));
jest.mock("~/renderer/logger", () => ({ critical: jest.fn() }));

const UNREADABLE = "ciphertext";

/** The app data, by key, as the storage reads it. */
const givenAppData = (data: Record<string, unknown>) =>
  jest.mocked(getKey).mockImplementation(async (_ns, keyPath) => data[keyPath]);

const restoredStorage = () => {
  restoreSponsoredRents();
  return jest.mocked(persistRents).mock.calls[0][0];
};

describe("restoreSponsoredRents", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.mocked(persistRents).mockResolvedValue(undefined);
  });

  it("keeps the rents in the app data, under the sponsoredRents key", async () => {
    givenAppData({ sponsoredRents: [{ id: "rent" }] });
    const storage = restoredStorage();

    await expect(storage.read()).resolves.toEqual([{ id: "rent" }]);
    storage.write([{ id: "saved" }]);
    expect(setKey).toHaveBeenCalledWith("app", "sponsoredRents", [{ id: "saved" }]);
  });

  it("keeps the rents apart once the saved ones can't be decrypted, which leaves them as they are", async () => {
    givenAppData({ sponsoredRents: UNREADABLE });
    const storage = restoredStorage();

    await expect(storage.read()).resolves.toBe(UNREADABLE);
    storage.write([{ $unreadableSince: 1 }]);
    expect(setKey).toHaveBeenCalledWith("app", "sponsoredRentsApart", {
      rents: [{ $unreadableSince: 1 }],
    });
    expect(setKey).not.toHaveBeenCalledWith("app", "sponsoredRents", expect.anything());
  });

  it("goes on with the rents kept apart, the newer ones, even once the saved ones decrypt", async () => {
    givenAppData({
      sponsoredRents: [{ id: "older" }],
      sponsoredRentsApart: { rents: [{ id: "newer" }] },
    });
    const storage = restoredStorage();

    await expect(storage.read()).resolves.toEqual([{ id: "newer" }]);
    storage.write([{ id: "saved" }]);
    expect(setKey).toHaveBeenCalledWith("app", "sponsoredRentsApart", { rents: [{ id: "saved" }] });
  });

  it("goes on with the rents kept apart once they are none, so the block doesn't start again", async () => {
    givenAppData({ sponsoredRents: UNREADABLE, sponsoredRentsApart: { rents: [] } });
    const storage = restoredStorage();

    await expect(storage.read()).resolves.toEqual([]);
  });

  it("keeps the rents in the app data while the key apart holds only its empty default", async () => {
    givenAppData({ sponsoredRents: [{ id: "rent" }], sponsoredRentsApart: {} });
    const storage = restoredStorage();

    await expect(storage.read()).resolves.toEqual([{ id: "rent" }]);
    storage.write([{ id: "saved" }]);
    expect(setKey).toHaveBeenCalledWith("app", "sponsoredRents", [{ id: "saved" }]);
  });

  it("refuses rents kept apart that can't be decrypted either", async () => {
    givenAppData({ sponsoredRents: [], sponsoredRentsApart: UNREADABLE });
    const storage = restoredStorage();

    await expect(storage.read()).resolves.toBe(UNREADABLE);
  });

  it("reports saved rents it can't restore", async () => {
    const error = new Error("The saved rents can't be read");
    jest.mocked(persistRents).mockRejectedValue(error);

    restoreSponsoredRents();
    await new Promise(setImmediate);

    expect(logger.critical).toHaveBeenCalledWith(error);
  });
});
