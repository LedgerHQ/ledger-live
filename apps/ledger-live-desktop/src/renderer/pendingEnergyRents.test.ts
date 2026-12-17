import { mockPendingEnergyRent } from "@domain/entity-pending-energy-rent/schema.mock";
import {
  areRentsLoaded,
  dropRent,
  getRentHold,
  resetRentsForTests,
  saveHeldRents,
} from "@ledgerhq/live-common/bridge/generic-coin-framework/sponsoredRents";
import logger from "~/renderer/logger";
import { hasBeenDecrypted, openPendingEnergyRents } from "~/renderer/storage";
import { loadPendingEnergyRents } from "./pendingEnergyRents";

jest.mock("~/renderer/storage", () => ({
  hasBeenDecrypted: jest.fn(),
  openPendingEnergyRents: jest.fn(),
}));
jest.mock("~/renderer/logger", () => ({ __esModule: true, default: { error: jest.fn() } }));

const rent = mockPendingEnergyRent();
const load = jest.fn();
const save = jest.fn();

describe("loadPendingEnergyRents", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    resetRentsForTests(null);
    jest.mocked(hasBeenDecrypted).mockResolvedValue(true);
    jest.mocked(openPendingEnergyRents).mockReturnValue({ load, save });
    load.mockResolvedValue([rent]);
    save.mockResolvedValue(undefined);
  });

  it("should hold the accounts of the rents app.json holds, and save the next ones there", async () => {
    await loadPendingEnergyRents();

    expect(getRentHold(rent.mainAccountId)?.rent.paymentTxId).toBe(rent.paymentTxId);

    await saveHeldRents();
    expect(save).toHaveBeenLastCalledWith([rent]);
    dropRent(rent.paymentTxId);
    await saveHeldRents();
    expect(save).toHaveBeenLastCalledWith([]);
  });

  it("should leave them unread while app.json is encrypted", async () => {
    jest.mocked(hasBeenDecrypted).mockResolvedValue(false);

    await loadPendingEnergyRents();

    expect(load).not.toHaveBeenCalled();
    expect(areRentsLoaded()).toBe(false);
  });

  it.each([
    ["the read fails", () => load.mockRejectedValueOnce(new Error("read failed"))],
    ["they are still encrypted", () => load.mockResolvedValueOnce("ciphertext")],
  ])(
    "should resolve with none loaded when %s, and read them the next time",
    async (_case, fail) => {
      fail();

      await expect(loadPendingEnergyRents()).resolves.toBeUndefined();
      expect(areRentsLoaded()).toBe(false);
      expect(logger.error).toHaveBeenCalledWith(
        "Pending energy rents read failed",
        expect.any(Error),
      );

      await loadPendingEnergyRents();
      expect(areRentsLoaded()).toBe(true);
    },
  );
});
