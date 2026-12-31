import { AGENT_INTENT_IDENTITY_KEY } from "@domain/entity-agent-intent-identity";
import asyncStorageWrapper from "LLM/storage/asyncStorageWrapper";
import mmkvStorageWrapper from "LLM/storage/mmkvStorageWrapper";
import { SPONSORED_RENTS_KEY, STORAGE_TYPE } from "LLM/storage/constants";
import { migrator } from "../asyncStorageToMMKV";
import { MIGRATION_STATUS } from "../constants";
import { MigrationStatus } from "../types";

afterEach(() => jest.restoreAllMocks());

describe("migrateData", () => {
  const getStringReturnValueMap: Record<string, string | null> = {
    key1: "value1",
    key2: null,
  };
  const keys = Object.keys(getStringReturnValueMap);
  let asKeyMethod: jest.SpyInstance;
  let asGetStringMethod: jest.SpyInstance;
  let mmkvSaveStringMethod: jest.SpyInstance;

  beforeEach(async () => {
    asKeyMethod = jest.spyOn(asyncStorageWrapper, "keys").mockResolvedValue(keys);
    asGetStringMethod = jest
      .spyOn(asyncStorageWrapper, "getString")
      .mockImplementation(key => Promise.resolve(getStringReturnValueMap[key]));
    mmkvSaveStringMethod = jest
      .spyOn(mmkvStorageWrapper, "saveString")
      .mockImplementation(() => undefined);

    await migrator.migrateData();
  });

  it("should call asyncStorageWrapper.keys", () => {
    expect(asKeyMethod).toHaveBeenCalled();
  });

  it.each(keys)("should call asyncStorageWrapper.getString for key %s", key => {
    expect(asGetStringMethod).toHaveBeenCalledWith(key);
  });

  it.each(keys.filter(key => getStringReturnValueMap[key] !== null))(
    "should call mmkvStorageWrapper.saveString for key %s with non-null value",
    key => {
      expect(mmkvSaveStringMethod).toHaveBeenCalledWith(key, getStringReturnValueMap[key]);
    },
  );
});

describe("migrate", () => {
  let markMigrationStatusInProgressMethod: jest.SpyInstance;
  let markMigrationStatusCompletedMethod: jest.SpyInstance;
  let selectMMKVStorageMethod: jest.SpyInstance;

  beforeEach(async () => {
    // Arrange
    const state = {
      storageType: STORAGE_TYPE.ASYNC_STORAGE,
      migrationStatus: MIGRATION_STATUS.NOT_STARTED,
      numberOfReadErrors: 0,
    };
    markMigrationStatusInProgressMethod = jest
      .spyOn(migrator, "markMigrationStatusInProgress")
      .mockImplementation(() => undefined);
    markMigrationStatusCompletedMethod = jest
      .spyOn(migrator, "markMigrationStatusCompleted")
      .mockImplementation(() => undefined);
    selectMMKVStorageMethod = jest
      .spyOn(migrator, "selectMMKVStorage")
      .mockImplementation(() => undefined);

    // Act
    await migrator.migrate(state);
  });

  it("should call migrator.markMigrationStatusInProgressMethod", () => {
    expect(markMigrationStatusInProgressMethod).toHaveBeenCalled();
  });

  it("should call migrator.markMigrationStatusCompleted", () => {
    expect(markMigrationStatusCompletedMethod).toHaveBeenCalled();
  });

  it("should call migrator.selectMMKVStorage", () => {
    expect(selectMMKVStorageMethod).toHaveBeenCalled();
  });
});

describe("migrate when an MMKV write fails on an account key", () => {
  const accountKey = "accounts.active.js:2:bitcoin:xpubTestAccount1:native_segwit";
  let result: boolean;

  beforeEach(async () => {
    // Arrange
    jest.spyOn(console, "error").mockImplementation(() => {});
    jest.spyOn(migrator, "markMigrationStatusInProgress").mockImplementation(() => undefined);
    jest.spyOn(asyncStorageWrapper, "keys").mockResolvedValue([accountKey]);
    jest.spyOn(asyncStorageWrapper, "getString").mockResolvedValue("{}");
    jest.spyOn(mmkvStorageWrapper, "saveString").mockImplementation(() => {
      throw new Error(`MMKV.set(...): Failed to set value for key "${accountKey}"!`);
    });

    // Act
    result = await migrator.migrate({
      storageType: STORAGE_TYPE.ASYNC_STORAGE,
      migrationStatus: MIGRATION_STATUS.NOT_STARTED,
      numberOfReadErrors: 0,
    });
  });

  it("should report the migration as failed", () => {
    expect(result).toBe(false);
  });

  it("should log the error without the account id", () => {
    const [[, loggedError]] = jest.mocked(console.error).mock.calls;
    expect(loggedError).toBeInstanceOf(Error);
    expect((loggedError as Error).message).toBe(
      'MMKV.set(...): Failed to set value for key "accounts.active.js:2:bitcoin:[redacted]:native_segwit"!',
    );
    expect((loggedError as Error).stack).not.toContain("xpubTestAccount");
  });
});

describe("resetMigration when deleting an account key fails", () => {
  const accountKey = "accounts.active.js:2:bitcoin:xpubTestAccount1:native_segwit";

  beforeEach(async () => {
    // Arrange
    jest.spyOn(console, "warn").mockImplementation(() => {});
    jest.spyOn(migrator, "markMigrationStatusNotStarted").mockImplementation(() => undefined);
    jest.spyOn(mmkvStorageWrapper, "keys").mockReturnValue([accountKey]);
    jest
      .spyOn(mmkvStorageWrapper, "delete")
      .mockRejectedValue(new Error(`MMKV.remove(...): Failed to remove key "${accountKey}"!`));

    // Act
    await migrator.resetMigration({
      storageType: STORAGE_TYPE.MMKV,
      migrationStatus: MIGRATION_STATUS.COMPLETED,
      numberOfReadErrors: 0,
    });
  });

  it("should log the error without the account id", () => {
    const [[, loggedError]] = jest.mocked(console.warn).mock.calls;
    expect((loggedError as Error).message).toBe(
      'MMKV.remove(...): Failed to remove key "accounts.active.js:2:bitcoin:[redacted]:native_segwit"!',
    );
    expect((loggedError as Error).stack).not.toContain("xpubTestAccount");
  });
});

describe("handleMigration", () => {
  let migrateMethod: jest.SpyInstance;

  function setupTests(migrationStatus: MigrationStatus) {
    beforeEach(() => {
      // Arrange
      migrateMethod = jest.spyOn(migrator, "migrate").mockResolvedValue(true);

      // Act
      migrator.handleMigration({
        storageType: STORAGE_TYPE.ASYNC_STORAGE,
        migrationStatus,
        numberOfReadErrors: 0,
      });
    });
  }

  describe("when migration status is not-started", () => {
    setupTests(MIGRATION_STATUS.NOT_STARTED);

    it("should call migrate", () => {
      expect(migrateMethod).toHaveBeenCalled();
    });
  });

  describe("when migration status is in-progress", () => {
    setupTests(MIGRATION_STATUS.IN_PROGRESS);

    it("should call migrate", () => {
      expect(migrateMethod).toHaveBeenCalled();
    });
  });

  describe("when migration status is completed", () => {
    setupTests(MIGRATION_STATUS.COMPLETED);

    it("should not call migrate", () => {
      expect(migrateMethod).not.toHaveBeenCalled();
    });
  });
});

describe("resetMigration", () => {
  let deleteMethod: jest.SpyInstance;
  let markMigrationStatusNotStartedMethod: jest.SpyInstance;

  beforeEach(async () => {
    // Arrange
    deleteMethod = jest
      .spyOn(mmkvStorageWrapper, "delete")
      .mockImplementation(() => Promise.resolve());
    markMigrationStatusNotStartedMethod = jest
      .spyOn(migrator, "markMigrationStatusNotStarted")
      .mockImplementation(() => undefined);

    // Act
    await migrator.resetMigration({
      storageType: STORAGE_TYPE.MMKV,
      migrationStatus: MIGRATION_STATUS.COMPLETED,
      numberOfReadErrors: 0,
    });
  });

  it("should delete the MMKV keys #mmkvStorage.delete", () => {
    expect(deleteMethod).toHaveBeenCalled();
  });

  it("should call markMigrationStatusNotStarted #markMigrationStatusNotStarted", () => {
    expect(markMigrationStatusNotStartedMethod).toHaveBeenCalled();
  });
});

describe.each([
  ["the App-18 identity", AGENT_INTENT_IDENTITY_KEY],
  ["the Tronify rent holds", SPONSORED_RENTS_KEY],
])("%s, which live in MMKV only", (_, MMKV_ONLY_KEY) => {
  const identity = JSON.stringify({ production: { memberCredentials: "kept" } });

  it("should not be copied from AsyncStorage over the MMKV one by a migration", async () => {
    jest.spyOn(asyncStorageWrapper, "keys").mockResolvedValue([MMKV_ONLY_KEY, "key1"]);
    const getString = jest.spyOn(asyncStorageWrapper, "getString").mockResolvedValue("older");
    const saveString = jest
      .spyOn(mmkvStorageWrapper, "saveString")
      .mockImplementation(() => undefined);

    await migrator.migrateData();

    expect(getString).not.toHaveBeenCalledWith(MMKV_ONLY_KEY);
    expect(saveString).not.toHaveBeenCalledWith(MMKV_ONLY_KEY, expect.anything());
    expect(saveString).toHaveBeenCalledWith("key1", "older");
  });

  it("should be kept by a reset, which clears every other MMKV key", async () => {
    jest.spyOn(migrator, "markMigrationStatusNotStarted").mockImplementation(() => undefined);
    mmkvStorageWrapper.saveString(MMKV_ONLY_KEY, identity);
    mmkvStorageWrapper.saveString("other", "value");

    await migrator.resetMigration({
      storageType: STORAGE_TYPE.MMKV,
      migrationStatus: MIGRATION_STATUS.COMPLETED,
      numberOfReadErrors: 0,
    });

    expect(mmkvStorageWrapper.getString(MMKV_ONLY_KEY)).toBe(identity);
    expect(mmkvStorageWrapper.getString("other")).toBeNull();
  });
});
