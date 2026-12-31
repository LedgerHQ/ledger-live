import {
  STORAGE_KEY,
  deserialize,
  parseDevToolsState,
  readDevToolsState,
  serialize,
  updateDevToolsState,
} from "../utils/devToolsStorageUtils";

describe("deserialize", () => {
  it("returns empty object for an empty JSON object", () => {
    expect(deserialize("{}")).toEqual({});
  });

  it("returns empty object for a non-object payload", () => {
    expect(deserialize("null")).toEqual({});
    expect(deserialize('"string"')).toEqual({});
    expect(deserialize("42")).toEqual({});
  });

  it("ignores a stored activeToolId", () => {
    expect(deserialize('{"activeToolId":"feature-flags"}')).toEqual({});
  });

  it("extracts a valid recentToolIds array", () => {
    expect(deserialize('{"recentToolIds":["a","b"]}')).toEqual({
      recentToolIds: ["a", "b"],
    });
  });

  it("filters non-string entries from recentToolIds", () => {
    expect(deserialize('{"recentToolIds":["a",1,null,"b"]}')).toEqual({
      recentToolIds: ["a", "b"],
    });
  });

  it("ignores recentToolIds when it is not an array", () => {
    expect(deserialize('{"recentToolIds":"not-an-array"}')).toEqual({});
  });
});

describe("deserialize pinnedToolIds", () => {
  it("extracts a valid pinnedToolIds array", () => {
    expect(deserialize('{"pinnedToolIds":["env"]}')).toEqual({ pinnedToolIds: ["env"] });
  });

  it("filters non-string entries from pinnedToolIds", () => {
    expect(deserialize('{"pinnedToolIds":["env",2,"app-config"]}')).toEqual({
      pinnedToolIds: ["env", "app-config"],
    });
  });

  it("loads data stored before pins existed", () => {
    expect(deserialize('{"recentToolIds":["a"]}')).toEqual({ recentToolIds: ["a"] });
  });
});

describe("parseDevToolsState", () => {
  it("is empty with nothing stored", () => {
    expect(parseDevToolsState(null)).toEqual({});
  });

  it("is empty for corrupted data instead of throwing", () => {
    expect(parseDevToolsState("not-valid-json")).toEqual({});
  });
});

describe("updateDevToolsState", () => {
  beforeEach(() => localStorage.clear());

  it("keeps the fields the patch does not set", () => {
    localStorage.setItem(STORAGE_KEY, serialize({ recentToolIds: ["a"], pinnedToolIds: ["b"] }));
    updateDevToolsState({ pinnedToolIds: ["b", "c"] });
    expect(readDevToolsState()).toEqual({ recentToolIds: ["a"], pinnedToolIds: ["b", "c"] });
  });

  it("says whether storage accepted the write", () => {
    expect(updateDevToolsState({ recentToolIds: ["a"] })).toBe(true);
    jest.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("Quota exceeded", "QuotaExceededError");
    });
    expect(updateDevToolsState({ recentToolIds: ["b"] })).toBe(false);
    jest.restoreAllMocks();
  });

  it("starts from an empty state when the stored one is corrupted", () => {
    localStorage.setItem(STORAGE_KEY, "not-valid-json");
    updateDevToolsState({ recentToolIds: ["a"] });
    expect(readDevToolsState()).toEqual({ recentToolIds: ["a"] });
  });
});
