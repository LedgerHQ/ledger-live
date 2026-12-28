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

/** The app data, by key, as the storage reads it; a write is read back on the next launch. */
function givenAppData(initial: Record<string, unknown>) {
  const data = { ...initial };
  jest.mocked(getKey).mockImplementation(async (_ns, keyPath) => data[keyPath]);
  jest.mocked(setKey).mockImplementation((_ns, keyPath, value) => {
    // Ciphertext that can't be decrypted refuses writes; the db logs it and the renderer goes on.
    if (data[keyPath] !== UNREADABLE) data[keyPath] = value;
  });
  return data;
}

/** One app launch: the storage the rents are restored from. */
const launch = () => {
  jest.mocked(persistRents).mockClear();
  restoreSponsoredRents();
  return jest.mocked(persistRents).mock.calls[0][0];
};

describe("restoreSponsoredRents", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.mocked(persistRents).mockResolvedValue(undefined);
  });

  it("keeps the rents in the app data, under the sponsoredRents key", async () => {
    const data = givenAppData({ sponsoredRents: [{ id: "rent" }] });
    const storage = launch();

    await expect(storage.read()).resolves.toEqual([{ id: "rent" }]);
    storage.write([{ id: "saved" }]);
    expect(data.sponsoredRents).toEqual([{ id: "saved" }]);
  });

  it("moves the rents to the other key once the saved ones can't be decrypted, and stays there", async () => {
    const data = givenAppData({ sponsoredRents: UNREADABLE, sponsoredRentsApart: [] });
    const first = launch();
    await expect(first.read()).resolves.toBe(UNREADABLE);
    first.write([{ $unreadableSince: 1 }]);

    const next = launch();

    await expect(next.read()).resolves.toEqual([{ $unreadableSince: 1 }]);
    next.write([]);
    await expect(launch().read()).resolves.toEqual([]);
    expect(data.sponsoredRents).toBe(UNREADABLE);
  });

  it("moves the rents back once the key apart can't be decrypted either", async () => {
    givenAppData({
      sponsoredRents: [],
      sponsoredRentsApart: UNREADABLE,
      sponsoredRentsInUse: "sponsoredRentsApart",
    });
    const first = launch();
    await expect(first.read()).resolves.toBe(UNREADABLE);
    first.write([{ $unreadableSince: 1 }]);

    await expect(launch().read()).resolves.toEqual([{ $unreadableSince: 1 }]);
  });

  it("never takes a key other than the two for rents from sponsoredRentsInUse", async () => {
    const data = givenAppData({
      settings: { loaded: true },
      sponsoredRents: [{ id: "rent" }],
      sponsoredRentsInUse: "settings",
    });
    const storage = launch();

    await expect(storage.read()).resolves.toEqual([{ id: "rent" }]);
    storage.write([{ id: "saved" }]);
    expect(data.sponsoredRents).toEqual([{ id: "saved" }]);
    expect(data.settings).toEqual({ loaded: true });
  });

  it("reports saved rents it can't restore", async () => {
    const error = new Error("The saved rents can't be read");
    jest.mocked(persistRents).mockRejectedValue(error);

    restoreSponsoredRents();
    await new Promise(setImmediate);

    expect(logger.critical).toHaveBeenCalledWith(error);
  });
});
