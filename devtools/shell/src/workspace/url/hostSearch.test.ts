import { readHostParam, withHostParam } from "./hostSearch";

describe("readHostParam", () => {
  it("reads the host", () => {
    expect(readHostParam("?tool=env&host=lld")).toBe("lld");
  });

  it.each(["", "?tool=env", "?host="])("gives undefined for %j", search => {
    expect(readHostParam(search)).toBeUndefined();
  });
});

describe("withHostParam", () => {
  it("sets the host and keeps the open tools", () => {
    expect(withHostParam("?tool=a&tabs=a", "lld")).toBe("?host=lld&tool=a&tabs=a");
  });

  it("replaces the host", () => {
    expect(withHostParam("?host=llm&tool=a&tabs=a", "lld")).toBe("?host=lld&tool=a&tabs=a");
  });

  it("removes the host", () => {
    expect(withHostParam("?host=lld&tool=a&tabs=a", undefined)).toBe("?tool=a&tabs=a");
  });
});
