import storage, { CHUNK_SIZE, CHUNKED_KEY } from "../asyncStorageWrapper";
import AsyncStorage from "@react-native-async-storage/async-storage";
import type { KeyValuePair } from "@react-native-async-storage/async-storage/lib/typescript/types";

afterEach(() => {
  jest.resetAllMocks();
});

describe("AsyncStorageWrapper", () => {
  let getAllKeysMethod: jest.SpyInstance;

  describe("keys", () => {
    const returnedKeys = ["a", "b", "c"];
    let result: Awaited<ReturnType<typeof storage.keys>>;

    beforeEach(async () => {
      // Arrange
      getAllKeysMethod = jest
        .spyOn(AsyncStorage, "getAllKeys")
        .mockImplementation(() => Promise.resolve(returnedKeys));

      // Act
      result = await storage.keys();
    });

    it("should call AsyncStorage#getAllKeys once", () => {
      expect(getAllKeysMethod).toHaveBeenCalledTimes(1);
    });

    it("should returns keys return by AsyncStorage#getAllKeys", () => {
      expect(result).toEqual(returnedKeys);
    });
  });

  describe("get", () => {
    describe("with a single key", () => {
      const returnedValue = `{"value": 1}`;
      let getItemMethod: jest.SpyInstance;
      let result: Awaited<ReturnType<typeof storage.get>>;

      beforeEach(async () => {
        // Arrange
        getItemMethod = jest
          .spyOn(AsyncStorage, "getItem")
          .mockImplementation(() => Promise.resolve(returnedValue));

        // Act
        result = await storage.get("key");
      });

      it("should call AsyncStorage#getItem once", () => {
        expect(getItemMethod).toHaveBeenCalledTimes(1);
      });

      it("should returns value return by AsyncStorage#getItem", () => {
        expect(result).toEqual(JSON.parse(returnedValue));
      });
    });

    describe("with multiple keys", () => {
      let multiGetMethod: jest.SpyInstance;

      const returnedValues = [
        ["key1", `{"a": 1}`],
        ["key2", `{"b": 2}`],
      ] as KeyValuePair[];
      let result: Awaited<ReturnType<typeof storage.get>>;

      beforeEach(async () => {
        // Arrange
        multiGetMethod = jest
          .spyOn(AsyncStorage, "multiGet")
          .mockImplementation(() => Promise.resolve(returnedValues));

        // Act
        result = await storage.get(["key1", "key2"]);
      });

      it("should call AsyncStorage#multiGet once", () => {
        expect(multiGetMethod).toHaveBeenCalledTimes(1);
      });

      it("should returns values return by AsyncStorage#multiGet", () => {
        expect(result).toEqual(returnedValues.map(([_, value]) => JSON.parse(value as string)));
      });
    });

    describe("with chunked key", () => {
      let expectedValue: string;
      let getItemMethod: jest.SpyInstance;
      let multiGetMethod: jest.SpyInstance;
      let result: Awaited<ReturnType<typeof storage.get>>;

      beforeEach(async () => {
        // Arrange
        const testKey = "key";
        const testItem = `{"a":1}`;
        const testLength = Math.ceil(CHUNK_SIZE / testItem.length);

        expectedValue = `[${Array(testLength).fill(testItem).join(",")}]`;

        const chunkListLenth = Math.ceil(expectedValue.length / CHUNK_SIZE);
        const multiGetResults: KeyValuePair[] = [];

        for (let i = 0; i < chunkListLenth; i++) {
          multiGetResults.push([
            `${testKey}${CHUNKED_KEY}${i}`,
            expectedValue.slice(i * CHUNK_SIZE, (i + 1) * CHUNK_SIZE),
          ]);
        }

        getItemMethod = jest
          .spyOn(AsyncStorage, "getItem")
          .mockImplementation(() => Promise.resolve(`${CHUNKED_KEY}${chunkListLenth}`));
        multiGetMethod = jest
          .spyOn(AsyncStorage, "multiGet")
          .mockImplementation(() => Promise.resolve(multiGetResults));

        // Act
        result = await storage.get("key");
      });

      it("should call AsyncStorage#getItem once", () => {
        expect(getItemMethod).toHaveBeenCalledTimes(1);
      });

      it("should call AsyncStorage#multiGet once", () => {
        expect(multiGetMethod).toHaveBeenCalledTimes(1);
      });

      it("should returns valid JSON string", () => {
        expect(result).toEqual(JSON.parse(expectedValue));
      });
    });
  });

  describe("getString", () => {
    describe("with a single key", () => {
      const returnedValue = `{"value": 1}`;
      let getItemMethod: jest.SpyInstance;
      let result: Awaited<ReturnType<typeof storage.getString>>;

      beforeEach(async () => {
        // Arrange
        getItemMethod = jest
          .spyOn(AsyncStorage, "getItem")
          .mockImplementation(() => Promise.resolve(returnedValue));

        // Act
        result = await storage.getString("key");
      });

      it("should call AsyncStorage#getItem once", () => {
        expect(getItemMethod).toHaveBeenCalledTimes(1);
      });

      it("should returns value return by AsyncStorage#getItem", () => {
        expect(result).toEqual(returnedValue);
      });
    });

    describe("with chunked key", () => {
      let expectedValue: string;
      let getItemMethod: jest.SpyInstance;
      let multiGetMethod: jest.SpyInstance;
      let result: Awaited<ReturnType<typeof storage.getString>>;

      beforeEach(async () => {
        // Arrange
        const testKey = "key";
        const testLength = CHUNK_SIZE + 1;
        const chunkListLength = Math.ceil(testLength / CHUNK_SIZE);
        const multiGetResults: KeyValuePair[] = [];

        expectedValue = Array(testLength).fill("a").join("");

        for (let i = 0; i < chunkListLength; i++) {
          multiGetResults.push([
            `${testKey}${CHUNKED_KEY}${i}`,
            expectedValue.slice(i * CHUNK_SIZE, (i + 1) * CHUNK_SIZE),
          ]);
        }

        getItemMethod = jest
          .spyOn(AsyncStorage, "getItem")
          .mockImplementation(() => Promise.resolve(`${CHUNKED_KEY}${chunkListLength}`));
        multiGetMethod = jest
          .spyOn(AsyncStorage, "multiGet")
          .mockImplementation(() => Promise.resolve(multiGetResults));

        // Act
        result = await storage.getString("key");
      });

      it("should call AsyncStorage#getItem once", () => {
        expect(getItemMethod).toHaveBeenCalledTimes(1);
      });

      it("should call AsyncStorage#multiGet once", () => {
        expect(multiGetMethod).toHaveBeenCalledTimes(1);
      });

      it("should returns the concatenated string", () => {
        expect(result).toEqual(expectedValue);
      });
    });
  });

  describe("save", () => {
    let multiSetMethod: jest.SpyInstance;

    describe("with a single key", () => {
      beforeEach(async () => {
        // Arrange
        multiSetMethod = jest
          .spyOn(AsyncStorage, "multiSet")
          .mockImplementation(() => Promise.resolve());

        // Act
        await storage.save("key", { value: 1 });
      });

      it("should call AsyncStorage#setItem", () => {
        expect(multiSetMethod).toHaveBeenCalledTimes(1);
      });

      it("should call AsyncStorage#setItem correct KeyValuePair", () => {
        expect(multiSetMethod).toHaveBeenCalledWith([["key", `{"value":1}`]]);
      });
    });

    describe("with multiple keys", () => {
      const keyValuePairs: [string, { value: number }][] = [
        ["key1", { value: 1 }],
        ["key2", { value: 2 }],
      ];

      beforeEach(async () => {
        // Arrange
        multiSetMethod = jest
          .spyOn(AsyncStorage, "multiSet")
          .mockImplementation(() => Promise.resolve());

        // Act
        await storage.save(keyValuePairs);
      });

      it("should call AsyncStorage#setItem", () => {
        expect(multiSetMethod).toHaveBeenCalledTimes(1);
      });

      it("should call AsyncStorage#setItem correct KeyValuePair", () => {
        expect(multiSetMethod).toHaveBeenCalledWith(
          keyValuePairs.map(([k, v]) => [k, JSON.stringify(v)]),
        );
      });
    });

    describe("with chunkable value", () => {
      let multiSetMethod: jest.SpyInstance;
      let multiSetArg: KeyValuePair[];

      beforeEach(async () => {
        // Arrange
        const testKey = "key";
        const testItem = `{"a":1}`;
        const testLength = Math.ceil(CHUNK_SIZE / testItem.length);
        const chunkableValue = `[${Array(testLength).fill(testItem).join(",")}]`;
        const chunkListLenth = Math.ceil(chunkableValue.length / CHUNK_SIZE);

        multiSetArg = [[testKey, `${CHUNKED_KEY}${chunkListLenth}`]];

        for (let i = 0; i < chunkListLenth; i++) {
          multiSetArg.push([
            `${testKey}${CHUNKED_KEY}${i}`,
            chunkableValue.slice(i * CHUNK_SIZE, (i + 1) * CHUNK_SIZE),
          ]);
        }

        multiSetMethod = jest
          .spyOn(AsyncStorage, "multiSet")
          .mockImplementation(() => Promise.resolve());

        // Act
        await storage.save(testKey, JSON.parse(chunkableValue));
      });

      it("should call AsyncStorageWrapper#multiSet once", () => {
        expect(multiSetMethod).toHaveBeenCalledTimes(1);
      });

      it("should call AsyncStorageWrapper#multiSet with the correct pairs", () => {
        expect(multiSetMethod).toHaveBeenCalledWith(multiSetArg);
      });
    });
  });

  describe("saveString", () => {
    let multiSet: jest.SpyInstance;

    describe("with a single key", () => {
      beforeEach(() => {
        // Arrange
        multiSet = jest.spyOn(AsyncStorage, "multiSet").mockImplementation(() => Promise.resolve());

        // Act
        storage.saveString("key", "stringToSave");
      });

      it("should call AsyncStorageWrapper#multiSet", () => {
        expect(multiSet).toHaveBeenCalledTimes(1);
      });

      it("should call AsyncStorageWrapper#multiSet with the correct pair", () => {
        expect(multiSet).toHaveBeenCalledWith([["key", "stringToSave"]]);
      });
    });

    describe("with chunkable value", () => {
      let multiSetMethod: jest.SpyInstance;
      let multiSetArg: KeyValuePair[];

      beforeEach(async () => {
        // Arrange
        const testKey = "key";
        const testLength = CHUNK_SIZE + 1;
        const chunksLength = Math.ceil(testLength / CHUNK_SIZE);
        const chunkableValue = Array(testLength).fill("a").join("");

        multiSetArg = [[testKey, `${CHUNKED_KEY}${chunksLength}`]];
        for (let i = 0; i < chunksLength; i++) {
          multiSetArg.push([
            `${testKey}${CHUNKED_KEY}${i}`,
            chunkableValue.slice(i * CHUNK_SIZE, (i + 1) * CHUNK_SIZE),
          ]);
        }

        multiSetMethod = jest
          .spyOn(AsyncStorage, "multiSet")
          .mockImplementation(() => Promise.resolve());

        // Act
        await storage.saveString(testKey, chunkableValue);
      });

      it("should call AsyncStorageWrapper#multiSet once", () => {
        expect(multiSetMethod).toHaveBeenCalledTimes(1);
      });

      it("should call AsyncStorageWrapper#multiSet with the correct pairs", () => {
        expect(multiSetMethod).toHaveBeenCalledWith(multiSetArg);
      });
    });
  });

  describe("update", () => {
    let getMethod: jest.SpyInstance;
    let saveMethod: jest.SpyInstance;
    const returnedValuesGet = { a: 1 };
    const updateValues = { b: 2 };

    beforeEach(async () => {
      // Arrange
      getMethod = jest
        .spyOn(storage, "get")
        .mockImplementation(() => Promise.resolve(returnedValuesGet));
      saveMethod = jest.spyOn(storage, "save").mockImplementation(() => Promise.resolve());

      // Act
      await storage.update("key", updateValues);
    });

    it("should call AsyncStorageWrapper#get", () => {
      expect(getMethod).toHaveBeenCalledTimes(1);
    });

    it("should call AsyncStorageWrapper#get with the correct key", () => {
      expect(getMethod).toHaveBeenCalledWith("key");
    });

    it("should call AsyncStorageWrapper#save", () => {
      expect(saveMethod).toHaveBeenCalledTimes(1);
    });

    it("should call AsyncStorageWrapper#save with the correct pair where values are merged", () => {
      expect(saveMethod).toHaveBeenCalledWith("key", { ...returnedValuesGet, ...updateValues });
    });
  });

  describe("delete", () => {
    let multiRemoveMethod: jest.SpyInstance;

    beforeEach(() => {
      jest
        .spyOn(AsyncStorage, "getAllKeys")
        .mockImplementation(() => Promise.resolve(["key1", "key2"]));
    });

    describe("with a single key", () => {
      const deleteKey = "key1";

      beforeEach(async () => {
        // Arrange
        multiRemoveMethod = jest
          .spyOn(AsyncStorage, "multiRemove")
          .mockImplementation(() => Promise.resolve());

        // Act
        await storage.delete(deleteKey);
      });

      it("should call AsyncStorage#multiRemove once", () => {
        expect(multiRemoveMethod).toHaveBeenCalledTimes(1);
      });

      it("should call AsyncStorage#multiRemove with the correct KeyValuePair", () => {
        expect(multiRemoveMethod).toHaveBeenCalledWith([deleteKey]);
      });
    });

    describe("with multiple keys", () => {
      const deleteKeys = ["key1", "key2"];

      beforeEach(async () => {
        // Arrange
        multiRemoveMethod = jest
          .spyOn(AsyncStorage, "multiRemove")
          .mockImplementation(() => Promise.resolve());

        // Act
        await storage.delete(deleteKeys);
      });

      it("should call AsyncStorage#multiRemove once", () => {
        expect(multiRemoveMethod).toHaveBeenCalledTimes(1);
      });

      it("should call AsyncStorage#multiRemove with the correct KeyValuePair", () => {
        expect(multiRemoveMethod).toHaveBeenCalledWith(deleteKeys);
      });
    });
  });

  describe("deleteAll", () => {
    let multiRemoveMethod: jest.SpyInstance;

    beforeEach(async () => {
      // Arrange
      multiRemoveMethod = jest
        .spyOn(AsyncStorage, "multiRemove")
        .mockImplementation(() => Promise.resolve());

      jest
        .spyOn(AsyncStorage, "getAllKeys")
        .mockImplementation(() => Promise.resolve(["key1", "key2", "key3"]));

      // Act
      await storage.deleteAll();
    });

    it("should call AsyncStorage#getAllKeys once", () => {
      expect(AsyncStorage.getAllKeys).toHaveBeenCalledTimes(1);
    });

    it("should call AsyncStorage#multiRemove once", () => {
      expect(multiRemoveMethod).toHaveBeenCalledTimes(1);
    });

    it("should call AsyncStorage#multiRemove with all keys", () => {
      expect(multiRemoveMethod).toHaveBeenCalledWith(["key1", "key2", "key3"]);
    });
  });

  describe("push", () => {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    let getMethod: jest.SpyInstance;
    let saveMethod: jest.SpyInstance;

    describe("when pushing value on non existing key", () => {
      const newValue = 1;

      beforeEach(async () => {
        // Arrange
        getMethod = jest.spyOn(storage, "get").mockImplementation(() => Promise.resolve(null));
        saveMethod = jest.spyOn(storage, "save").mockImplementation(() => Promise.resolve());

        // Act
        await storage.push("key", newValue);
      });

      it("should call AsyncStorage#save once", () => {
        expect(saveMethod).toHaveBeenCalledTimes(1);
      });

      it("should call AsyncStorage#save with the correct KeyValuePair", () => {
        expect(saveMethod).toHaveBeenCalledWith("key", [newValue]);
      });
    });

    describe("when pushing value on existing key containing an array", () => {
      const newValue = 2;
      const existingValues = [1];

      beforeEach(async () => {
        // Arrange
        getMethod = jest
          .spyOn(storage, "get")
          .mockImplementation(() => Promise.resolve(existingValues));
        saveMethod = jest.spyOn(storage, "save").mockImplementation(() => Promise.resolve());

        // Act
        await storage.push("key", newValue);
      });

      it("should call AsyncStorage#save once", () => {
        expect(saveMethod).toHaveBeenCalledTimes(1);
      });

      it("should call AsyncStorage#save with the correct KeyValuePair", () => {
        expect(saveMethod).toHaveBeenCalledWith("key", [...existingValues, newValue]);
      });
    });

    describe("when pushing value on existing key not containing an array", () => {
      const newValue = 2;
      let err: Error;

      beforeEach(async () => {
        // Arrange
        getMethod = jest.spyOn(storage, "get").mockImplementation(() => Promise.resolve(1));
        saveMethod = jest.spyOn(storage, "save").mockImplementation(() => Promise.resolve());

        // Act
        try {
          await storage.push("key", newValue);
        } catch (e) {
          err = e as Error;
        }
      });

      it("should not call AsyncStorage#save", () => {
        expect(saveMethod).not.toHaveBeenCalled();
      });

      it("should throw an error", () => {
        expect(err).toBeInstanceOf(Error);
      });
    });
  });
});

describe("stringify", () => {
  const testKeys = ["key1", "key2"];
  const multiGetResults: KeyValuePair[] = [
    ["key1", `{"a": 1}`],
    ["key2", `{"b": 1}`],
  ];

  let keysMethod: jest.SpyInstance;
  let multiGetMethod: jest.SpyInstance;
  let result: Awaited<ReturnType<typeof storage.stringify>>;

  beforeEach(async () => {
    // Arrange

    keysMethod = jest.spyOn(storage, "keys").mockImplementation(() => Promise.resolve(testKeys));
    multiGetMethod = jest
      .spyOn(AsyncStorage, "multiGet")
      .mockImplementation(() => Promise.resolve(multiGetResults));

    // Act
    result = await storage.stringify();
  });

  it("should call AsyncStorage#keys once", () => {
    expect(keysMethod).toHaveBeenCalledTimes(1);
  });

  it("should call AsyncStorage#multiGet once", () => {
    expect(multiGetMethod).toHaveBeenCalledTimes(1);
  });

  it("should call AsyncStorage#multiGet with correponding keys", () => {
    expect(multiGetMethod).toHaveBeenCalledWith(testKeys);
  });

  it("should returns the storage content as a JSON string", () => {
    expect(result).toBe(JSON.stringify(Object.fromEntries(multiGetResults)));
  });
});

const chunk = (key: string, index: number) => `${key}${CHUNKED_KEY}${index}`;

describe("removeStaleChunks", () => {
  let multiRemoveMethod: jest.SpyInstance;

  const arrange = (heads: KeyValuePair[], allKeys: string[]) => {
    jest.spyOn(AsyncStorage, "getAllKeys").mockResolvedValue(allKeys);
    jest.spyOn(AsyncStorage, "multiGet").mockResolvedValue(heads);
    multiRemoveMethod = jest.spyOn(AsyncStorage, "multiRemove").mockResolvedValue();
  };

  it("removes the chunks past the count that the current value holds", async () => {
    arrange([["a", `${CHUNKED_KEY}1`]], ["a", chunk("a", 0), chunk("a", 1), chunk("a", 2)]);

    await storage.removeStaleChunks(["a"]);

    expect(multiRemoveMethod).toHaveBeenCalledWith([chunk("a", 1), chunk("a", 2)]);
  });

  it("removes every chunk of a value that is no longer chunked", async () => {
    arrange([["a", `{"value": 1}`]], ["a", chunk("a", 0), chunk("a", 1), "b", chunk("b", 0)]);

    await storage.removeStaleChunks(["a"]);

    expect(multiRemoveMethod).toHaveBeenCalledWith([chunk("a", 0), chunk("a", 1)]);
  });

  it("removes nothing when every chunk belongs to the current value", async () => {
    arrange([["a", `${CHUNKED_KEY}2`]], ["a", chunk("a", 0), chunk("a", 1)]);

    await storage.removeStaleChunks(["a"]);

    expect(multiRemoveMethod).not.toHaveBeenCalled();
  });
});

describe("read", () => {
  const arrange = (items: Record<string, string>) => {
    jest
      .spyOn(AsyncStorage, "getItem")
      .mockImplementation(key => Promise.resolve(items[key] ?? null));
    jest
      .spyOn(AsyncStorage, "multiGet")
      .mockImplementation(keys =>
        Promise.resolve(keys.map<KeyValuePair>(key => [key, items[key] ?? null])),
      );
  };

  it("reads a value", async () => {
    arrange({ a: `{"value":1}` });

    expect(await storage.read("a")).toEqual({ status: "found", value: { value: 1 } });
  });

  it("reads a chunked value", async () => {
    arrange({ a: `${CHUNKED_KEY}2`, [chunk("a", 0)]: `{"value"`, [chunk("a", 1)]: ":1}" });

    expect(await storage.read("a")).toEqual({ status: "found", value: { value: 1 } });
  });

  it("tells an absent value", async () => {
    arrange({});

    expect(await storage.read("a")).toEqual({ status: "absent" });
  });

  it("tells a value that cannot be parsed", async () => {
    arrange({ a: `{"value":` });

    expect(await storage.read("a")).toEqual({ status: "malformed" });
  });

  it("tells a chunked value that lost a chunk", async () => {
    arrange({ a: `${CHUNKED_KEY}2`, [chunk("a", 0)]: `{"value":1}` });

    expect(await storage.read("a")).toEqual({ status: "malformed" });
  });

  it("rejects when a chunk cannot be read", async () => {
    arrange({ a: `${CHUNKED_KEY}2` });
    jest.spyOn(AsyncStorage, "multiGet").mockRejectedValue(new Error("io"));

    await expect(storage.read("a")).rejects.toThrow("io");
  });
});

describe("deleteExact", () => {
  it("deletes the keys and their chunks, and no key that only contains one of them", async () => {
    jest
      .spyOn(AsyncStorage, "getAllKeys")
      .mockResolvedValue(["a", chunk("a", 0), "ab", chunk("ab", 0), "b"]);
    const multiRemoveMethod = jest.spyOn(AsyncStorage, "multiRemove").mockResolvedValue();

    await storage.deleteExact(["a"]);

    expect(multiRemoveMethod).toHaveBeenCalledWith(["a", chunk("a", 0)]);
  });

  it("removes nothing when no key matches", async () => {
    jest.spyOn(AsyncStorage, "getAllKeys").mockResolvedValue(["b"]);
    const multiRemoveMethod = jest.spyOn(AsyncStorage, "multiRemove").mockResolvedValue();

    await storage.deleteExact(["a"]);

    expect(multiRemoveMethod).not.toHaveBeenCalled();
  });
});
