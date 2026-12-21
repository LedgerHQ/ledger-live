import { getAnimationData } from "./animations";

jest.mock("./animations/dark-collapse.json", () => ({ dark: "collapse" }));
jest.mock("./animations/dark-expand.json", () => ({ dark: "expand" }));
jest.mock("./animations/light-collapse.json", () => ({ light: "collapse" }));
jest.mock("./animations/light-expand.json", () => ({ light: "expand" }));

describe("getAnimationData", () => {
  it("returns the dark animations for the dark theme", () => {
    expect(getAnimationData("dark")).toEqual({
      collapse: { dark: "collapse" },
      expand: { dark: "expand" },
    });
  });

  it("returns the light animations for the light theme", () => {
    expect(getAnimationData("light")).toEqual({
      collapse: { light: "collapse" },
      expand: { light: "expand" },
    });
  });
});
