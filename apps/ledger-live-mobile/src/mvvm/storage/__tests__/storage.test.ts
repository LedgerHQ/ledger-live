import { track } from "@shared/analytics";
import { createStorage } from "LLM/storage";
import mmkvStorageWrapper from "../mmkvStorageWrapper";

beforeEach(() => {
  jest.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => jest.clearAllMocks());

const error = new Error("Test error");
function noop() {}

function loggedErrors(): string {
  return JSON.stringify(jest.mocked(console.error).mock.calls);
}

function accountKey(xpub: string): string {
  return `accounts.active.js:2:bitcoin:${xpub}:native_segwit`;
}

describe("storage", () => {
  describe("delegates to MMKV", () => {
    it("keys", async () => {
      const keys = jest.spyOn(mmkvStorageWrapper, "keys").mockReturnValue(["key1", "key2"]);
      await expect(createStorage().keys()).resolves.toEqual(["key1", "key2"]);
      expect(keys).toHaveBeenCalledTimes(1);
    });

    it("get", async () => {
      const get = jest.spyOn(mmkvStorageWrapper, "get").mockReturnValue({ a: 1 });
      await expect(createStorage().get("key")).resolves.toEqual({ a: 1 });
      expect(get).toHaveBeenCalledWith("key");
    });

    it("getString", async () => {
      const getString = jest.spyOn(mmkvStorageWrapper, "getString").mockReturnValue("value");
      await expect(createStorage().getString("key")).resolves.toBe("value");
      expect(getString).toHaveBeenCalledWith("key");
    });

    it("save", async () => {
      const save = jest.spyOn(mmkvStorageWrapper, "save").mockImplementation(noop);
      await createStorage().save("key", { a: 1 });
      expect(save).toHaveBeenCalledWith("key", { a: 1 });
    });

    it("saveString", async () => {
      const saveString = jest.spyOn(mmkvStorageWrapper, "saveString").mockImplementation(noop);
      await createStorage().saveString("key", "value");
      expect(saveString).toHaveBeenCalledWith("key", "value");
    });

    it("update", async () => {
      const update = jest.spyOn(mmkvStorageWrapper, "update").mockImplementation(noop);
      await createStorage().update("key", { a: 1 });
      expect(update).toHaveBeenCalledWith("key", { a: 1 });
    });

    it("delete", async () => {
      const del = jest.spyOn(mmkvStorageWrapper, "delete").mockResolvedValue();
      await createStorage().delete(["key1", "key2"]);
      expect(del).toHaveBeenCalledWith(["key1", "key2"]);
    });

    it("deleteAll", async () => {
      const deleteAll = jest.spyOn(mmkvStorageWrapper, "deleteAll").mockResolvedValue();
      await createStorage().deleteAll();
      expect(deleteAll).toHaveBeenCalledTimes(1);
    });

    it("push", async () => {
      const push = jest.spyOn(mmkvStorageWrapper, "push").mockImplementation(noop);
      await createStorage().push("key", 1);
      expect(push).toHaveBeenCalledWith("key", 1);
    });

    it("stringify", async () => {
      jest.spyOn(mmkvStorageWrapper, "stringify").mockReturnValue('{"key":1}');
      await expect(createStorage().stringify()).resolves.toBe('{"key":1}');
    });
  });

  describe("on error", () => {
    it("rejects with the error and logs the operation and key", async () => {
      jest.spyOn(mmkvStorageWrapper, "getString").mockImplementation(() => {
        throw error;
      });

      await expect(createStorage().getString("key")).rejects.toThrow("Test error");
      expect(console.error).toHaveBeenCalledWith("Error with extra data:", error, {
        op: "getString",
        key: "key",
      });
    });

    it("logs only the key count of a bulk operation", async () => {
      jest.spyOn(mmkvStorageWrapper, "get").mockImplementation(() => {
        throw error;
      });

      await createStorage()
        .get([accountKey("xpubTestAccount1"), accountKey("xpubTestAccount2")])
        .catch(noop);

      expect(console.error).toHaveBeenCalledWith("Error with extra data:", error, {
        op: "get",
        keyCount: 2,
      });
      expect(loggedErrors()).not.toContain("xpubTestAccount");
    });

    it("does not log the saved values", async () => {
      jest.spyOn(mmkvStorageWrapper, "save").mockImplementation(() => {
        throw error;
      });

      await createStorage()
        .save([[accountKey("xpubTestAccount1"), { privatekey: "secret-bulk-value" }]])
        .catch(noop);

      expect(loggedErrors()).not.toContain("xpubTestAccount");
      expect(loggedErrors()).not.toContain("secret-bulk-value");
    });

    it("tracks a value that cannot be parsed", async () => {
      const syntaxError = new SyntaxError("Unexpected token");
      jest.spyOn(mmkvStorageWrapper, "get").mockImplementation(() => {
        throw syntaxError;
      });

      await createStorage().get("key").catch(noop);

      expect(track).toHaveBeenCalledWith("StorageError", {
        error: "SyntaxError",
        stackTrace: syntaxError.stack,
      });
    });

    it("does not track other errors", async () => {
      jest.spyOn(mmkvStorageWrapper, "get").mockImplementation(() => {
        throw error;
      });

      await createStorage().get("key").catch(noop);

      expect(track).not.toHaveBeenCalledWith("StorageError", expect.anything());
    });
  });
});
