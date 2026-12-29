import { persistRents } from "@ledgerhq/live-common/bridge/generic-coin-framework/sponsoredRents";
import logger from "~/renderer/logger";
import { restoreSponsoredRents } from "~/renderer/sponsoredRents";
import { getKey, saveKeyNowUntilReset } from "~/renderer/storage";

jest.mock("@ledgerhq/live-common/bridge/generic-coin-framework/sponsoredRents", () => ({
  persistRents: jest.fn(),
}));
jest.mock("~/renderer/storage", () => ({ getKey: jest.fn(), saveKeyNowUntilReset: jest.fn() }));

const saveKeyNow = jest.fn();
jest.mock("~/renderer/logger", () => ({ critical: jest.fn() }));

const UNREADABLE = "ciphertext";

/** The app data, by key, as the storage reads it; a write is read back on the next launch. */
function givenAppData(initial: Record<string, unknown>) {
  const data = { ...initial };
  jest.mocked(getKey).mockImplementation(async (_ns, keyPath) => data[keyPath]);
  jest.mocked(saveKeyNowUntilReset).mockReturnValue(saveKeyNow);
  saveKeyNow.mockImplementation(async (_ns: string, keyPath: string, value: unknown) => {
    // Ciphertext that can't be decrypted is kept and refuses writes.
    if (data[keyPath] === UNREADABLE) throw new Error("its ciphertext is unreadable and kept");
    data[keyPath] = value;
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

  it("binds every rent write to the database the rents were restored from", async () => {
    givenAppData({ sponsoredRents: UNREADABLE, sponsoredRentsApart: [] });
    const storage = launch();
    expect(saveKeyNowUntilReset).toHaveBeenCalledTimes(1);

    await storage.read();
    await storage.write([]);

    expect(saveKeyNowUntilReset).toHaveBeenCalledTimes(1);
    expect(saveKeyNow).toHaveBeenCalledTimes(3);
  });

  it("keeps the rents in the app data, under the sponsoredRents key", async () => {
    const data = givenAppData({ sponsoredRents: [{ id: "rent" }] });
    const storage = launch();

    await expect(storage.read()).resolves.toEqual([{ id: "rent" }]);
    await storage.write([{ id: "saved" }]);
    expect(data.sponsoredRents).toEqual([{ id: "saved" }]);
  });

  it("moves the rents to the other key once the saved ones can't be decrypted, and stays there", async () => {
    const data = givenAppData({ sponsoredRents: UNREADABLE, sponsoredRentsApart: [] });
    const first = launch();
    await expect(first.read()).resolves.toBe(UNREADABLE);
    await first.write([{ $unreadableSince: 1 }]);

    const next = launch();

    await expect(next.read()).resolves.toEqual([{ $unreadableSince: 1 }]);
    await next.write([]);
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
    await first.write([{ $unreadableSince: 1 }]);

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
    await storage.write([{ id: "saved" }]);
    expect(data.sponsoredRents).toEqual([{ id: "saved" }]);
    expect(data.settings).toEqual({ loaded: true });
  });

  it("rejects a write the db can't keep, so no payment goes out before its hold is saved", async () => {
    givenAppData({ sponsoredRents: [] });
    jest.mocked(saveKeyNow).mockRejectedValueOnce(new Error("disk full"));
    const storage = launch();
    await storage.read();

    await expect(storage.write([{ id: "held" }])).rejects.toThrow("disk full");
  });

  it("keeps renting blocked after a restart even when the mark wasn't written", async () => {
    givenAppData({ sponsoredRents: UNREADABLE, sponsoredRentsApart: [] });
    const first = launch();
    await expect(first.read()).resolves.toBe(UNREADABLE);
    // The app quits before live-common writes its own mark.

    const next = await launch().read();

    expect(next).toEqual([{ $unreadableSince: expect.any(Number) }]);
  });

  it("reports saved rents it can't restore", async () => {
    const error = new Error("The saved rents can't be read");
    jest.mocked(persistRents).mockRejectedValue(error);

    restoreSponsoredRents();
    await new Promise(setImmediate);

    expect(logger.critical).toHaveBeenCalledWith(error);
  });
});
