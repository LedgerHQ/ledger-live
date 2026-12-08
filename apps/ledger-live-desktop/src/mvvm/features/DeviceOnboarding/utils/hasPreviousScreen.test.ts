import { hasPreviousScreen } from "./hasPreviousScreen";

describe("hasPreviousScreen", () => {
  afterEach(() => window.history.replaceState(null, ""));

  it("reads a memory router index", () => {
    expect(hasPreviousScreen({ index: 1 })).toBe(true);
    expect(hasPreviousScreen({ index: 0 })).toBe(false);
  });

  it("reads the browser history index without a memory router", () => {
    window.history.replaceState({ idx: 2 }, "");
    expect(hasPreviousScreen({})).toBe(true);

    window.history.replaceState({ idx: 0 }, "");
    expect(hasPreviousScreen({})).toBe(false);
  });

  it("has no previous screen when no index is known", () => {
    window.history.replaceState(null, "");
    expect(hasPreviousScreen({})).toBe(false);
  });
});
