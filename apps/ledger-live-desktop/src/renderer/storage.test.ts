import { db } from "~/renderer/bridge";
import { mockAgentIntentIdentityRecord } from "@domain/entity-agent-intent-identity/schema.mock";
import * as flushInRoundsModule from "~/helpers/flushInRounds";
import { mockPendingEnergyRent } from "@domain/entity-pending-energy-rent/schema.mock";
import {
  flushPendingWrites,
  openPendingEnergyRents,
  persistAgentIntentIdentity,
  resetAll,
  setKey,
} from "./storage";

jest.mock("~/helpers/flushInRounds", () => ({
  __esModule: true,
  ...jest.requireActual("~/helpers/flushInRounds"),
}));

function blockNextMainWrite(): () => void {
  let answer: (() => void) | undefined;
  jest.mocked(db.setKey).mockReturnValueOnce(new Promise<void>(resolve => (answer = resolve)));
  return () => answer?.();
}

describe("renderer storage", () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.mocked(db.setKey).mockClear();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it("holds a write for the debounce delay", async () => {
    setKey("app", "ptx", { lastScreen: "swap" });

    await jest.advanceTimersByTimeAsync(999);
    expect(db.setKey).not.toHaveBeenCalled();

    await jest.advanceTimersByTimeAsync(1);
    expect(db.setKey).toHaveBeenCalledWith("app", "ptx", { lastScreen: "swap" });
  });

  it("sends the debounced writes to main on flush", async () => {
    setKey("app", "ptx", { lastScreen: "swap" });
    setKey("app", "history", { lastSeenOperationDate: null });
    expect(db.setKey).not.toHaveBeenCalled();

    await flushPendingWrites();

    expect(db.setKey).toHaveBeenCalledWith("app", "ptx", { lastScreen: "swap" });
    expect(db.setKey).toHaveBeenCalledWith("app", "history", { lastSeenOperationDate: null });
  });

  it("waits on flush until main has the write", async () => {
    const answer = blockNextMainWrite();
    setKey("app", "ptx", { lastScreen: "earn" });

    let flushed = false;
    const flushing = flushPendingWrites().then(() => (flushed = true));
    await Promise.resolve();
    expect(flushed).toBe(false);

    answer();
    await flushing;
    expect(flushed).toBe(true);
  });

  it("flushes the writes queued while main saves the first ones", async () => {
    const answer = blockNextMainWrite();
    setKey("app", "ptx", { lastScreen: "earn" });

    const flushing = flushPendingWrites();
    await Promise.resolve();
    setKey("app", "ptx", { lastScreen: "swap" });
    answer();
    await flushing;

    expect(db.setKey).toHaveBeenCalledTimes(2);
    expect(db.setKey).toHaveBeenLastCalledWith("app", "ptx", { lastScreen: "swap" });
  });

  it("sends the writes of a key to main in order", async () => {
    const answer = blockNextMainWrite();
    setKey("app", "ptx", { lastScreen: "earn" });
    const first = flushPendingWrites();
    await Promise.resolve();

    setKey("app", "ptx", { lastScreen: "swap" });
    const second = flushPendingWrites();
    await Promise.resolve();
    expect(db.setKey).toHaveBeenCalledTimes(1);

    answer();
    await Promise.all([first, second]);
    expect(db.setKey).toHaveBeenCalledTimes(2);
    expect(db.setKey).toHaveBeenLastCalledWith("app", "ptx", { lastScreen: "swap" });
  });

  it("waits on a second flush until the writes of the first one reach main", async () => {
    const answerEarlierWrite = blockNextMainWrite();
    setKey("app", "ptx", { lastScreen: "earn" });
    await jest.advanceTimersByTimeAsync(1000);
    setKey("app", "ptx", { lastScreen: "swap" });
    const first = flushPendingWrites();

    const lastMainWriteOnSecondFlushEnd = flushPendingWrites().then(
      () => jest.mocked(db.setKey).mock.lastCall,
    );
    await jest.runAllTimersAsync();
    answerEarlierWrite();

    expect(await lastMainWriteOnSecondFlushEnd).toEqual(["app", "ptx", { lastScreen: "swap" }]);
    await first;
  });

  it("runs the next flush after a flush that failed", async () => {
    const flushInRoundsSpy = jest
      .spyOn(flushInRoundsModule, "flushInRounds")
      .mockRejectedValueOnce(new Error("flush failed"));
    await expect(flushPendingWrites()).rejects.toThrow("flush failed");

    setKey("app", "ptx", { lastScreen: "swap" });
    await flushPendingWrites();

    expect(db.setKey).toHaveBeenCalledWith("app", "ptx", { lastScreen: "swap" });
    flushInRoundsSpy.mockRestore();
  });

  it("drops the pending writes on reset", async () => {
    setKey("app", "ptx", { lastScreen: "market" });

    await resetAll();
    await flushPendingWrites();
    await jest.runAllTimersAsync();

    expect(db.setKey).not.toHaveBeenCalled();
  });

  it("drops on reset a write queued behind a blocked write", async () => {
    const answer = blockNextMainWrite();
    setKey("app", "ptx", { lastScreen: "earn" });
    void flushPendingWrites();
    await Promise.resolve();
    setKey("app", "ptx", { lastScreen: "swap" });
    await jest.runAllTimersAsync();

    await resetAll();
    answer();
    await flushPendingWrites();
    await jest.runAllTimersAsync();

    expect(db.setKey).toHaveBeenCalledTimes(1);
    expect(db.setKey).toHaveBeenCalledWith("app", "ptx", { lastScreen: "earn" });
  });
});

describe("persistAgentIntentIdentity", () => {
  const records = { production: mockAgentIntentIdentityRecord() };

  beforeEach(() => {
    jest.mocked(db.setKey).mockClear();
    jest.mocked(db.saveNow).mockClear();
  });

  it("should send the identity to main, then wait for app.json to be written", async () => {
    await persistAgentIntentIdentity(() => records);

    expect(db.setKey).toHaveBeenCalledWith("app", "agentIntentIdentity", records);
    expect(db.saveNow).toHaveBeenCalledWith("app");
    expect(jest.mocked(db.setKey).mock.invocationCallOrder[0]).toBeLessThan(
      jest.mocked(db.saveNow).mock.invocationCallOrder[0],
    );
  });

  it("should send the debounced writes first, so an older identity cannot land after it", async () => {
    jest.useFakeTimers();
    const older = { production: mockAgentIntentIdentityRecord({ trustchain: null }) };
    setKey("app", "agentIntentIdentity", older);

    await persistAgentIntentIdentity(() => records);

    expect(jest.mocked(db.setKey).mock.calls.map(([, , value]) => value)).toEqual([older, records]);
    jest.useRealTimers();
  });

  it("should read the identity once the debounced writes reached main", async () => {
    jest.useFakeTimers();
    let current = { production: mockAgentIntentIdentityRecord({ trustchain: null }) };
    setKey("app", "agentIntentIdentity", current);
    const answerMain = blockNextMainWrite();

    const persisting = persistAgentIntentIdentity(() => current);
    await jest.advanceTimersByTimeAsync(0);
    current = records;
    answerMain();
    await persisting;

    expect(jest.mocked(db.setKey).mock.calls.at(-1)).toEqual([
      "app",
      "agentIntentIdentity",
      records,
    ]);
    jest.useRealTimers();
  });

  it("should write nothing before the identity was read", async () => {
    await persistAgentIntentIdentity(() => undefined);

    expect(db.setKey).not.toHaveBeenCalled();
    expect(db.saveNow).not.toHaveBeenCalled();
  });

  it("should reject without writing when the database is reset while the writes flush", async () => {
    jest.useFakeTimers();
    setKey("app", "agentIntentIdentity", records);
    const answerMain = blockNextMainWrite();

    const persisting = persistAgentIntentIdentity(() => records);
    await jest.advanceTimersByTimeAsync(0);
    await resetAll();
    answerMain();

    await expect(persisting).rejects.toThrow("reset before the Agent Intent identity was written");
    expect(db.setKey).toHaveBeenCalledTimes(1);
    jest.useRealTimers();
  });

  it("should reject when the database is reset before app.json is written", async () => {
    jest.mocked(db.saveNow).mockImplementationOnce(async () => {
      await resetAll();
    });

    await expect(persistAgentIntentIdentity(() => records)).rejects.toThrow(
      "reset before the Agent Intent identity was written",
    );
  });

  it("should reject when app.json could not be written", async () => {
    const failure = new Error("disk full");
    jest.mocked(db.saveNow).mockRejectedValueOnce(failure);

    await expect(persistAgentIntentIdentity(() => records)).rejects.toBe(failure);
  });
});

describe("openPendingEnergyRents", () => {
  const rents = [mockPendingEnergyRent()];

  beforeEach(() => {
    jest.mocked(db.setKey).mockClear();
    jest.mocked(db.saveNow).mockClear();
  });

  it("should load the rents app.json holds", async () => {
    jest.mocked(db.getKey).mockResolvedValueOnce(rents);

    await expect(openPendingEnergyRents().load()).resolves.toEqual(rents);
  });

  it("should resolve a save once app.json holds the rents", async () => {
    await openPendingEnergyRents().save(rents);

    expect(db.setKey).toHaveBeenCalledWith("app", "pendingEnergyRents", rents);
    expect(db.saveNow).toHaveBeenCalledWith("app");
  });

  it("should reject when the database is reset before app.json is written", async () => {
    jest.mocked(db.saveNow).mockImplementationOnce(async () => {
      await resetAll();
    });

    await expect(openPendingEnergyRents().save([])).rejects.toThrow("reset before");
  });

  it("should write nothing, and load nothing, once the database it opened was reset", async () => {
    const storage = openPendingEnergyRents();
    jest.mocked(db.getKey).mockResolvedValueOnce(rents);
    const loading = storage.load();

    await resetAll();

    await expect(loading).rejects.toThrow("reset before");
    await expect(storage.save(rents)).rejects.toThrow("reset before");
    expect(db.setKey).not.toHaveBeenCalled();
  });
});
