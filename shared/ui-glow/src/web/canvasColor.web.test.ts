import { parseCssColorToRgb } from "./canvasColor";

function fakeTwoDimensionalCanvas(pixel: [number, number, number]) {
  const painter = {
    fillStyle: "",
    fillRect: jest.fn(),
    getImageData: jest.fn(() => ({ data: [...pixel, 255] })),
  };
  jest
    .spyOn(HTMLCanvasElement.prototype, "getContext")
    .mockReturnValue(painter as unknown as RenderingContext);
  return painter;
}

afterEach(() => {
  jest.restoreAllMocks();
});

describe("parseCssColorToRgb", () => {
  it.each([
    ["#ffffff", [1, 1, 1]],
    ["#000000", [0, 0, 0]],
    ["#ff0000", [1, 0, 0]],
    ["#f00", [1, 0, 0]],
    ["#FF0000", [1, 0, 0]],
    ["  #ff0000  ", [1, 0, 0]],
    ["#ff000080", [1, 0, 0]],
  ])("should read the hex color %s without asking the browser", (color, expectedRgb) => {
    const getContext = jest.spyOn(HTMLCanvasElement.prototype, "getContext");

    expect(parseCssColorToRgb(color)).toEqual(expectedRgb);
    expect(getContext).not.toHaveBeenCalled();
  });

  it.each(["rgb(255, 0, 0)", "red", "hsl(0 100% 50%)", "var(--canvas)"])(
    "should ask the browser to paint %s and read the pixel",
    color => {
      const painter = fakeTwoDimensionalCanvas([255, 0, 0]);

      expect(parseCssColorToRgb(color)).toEqual([1, 0, 0]);
      expect(painter.fillRect).toHaveBeenCalled();
    },
  );

  it.each(["", "not a color", "#ggg", "ffffff"])("should give black for %j", color => {
    const painter = fakeTwoDimensionalCanvas([255, 0, 0]);

    expect(parseCssColorToRgb(color)).toEqual([0, 0, 0]);
    expect(painter.fillRect).not.toHaveBeenCalled();
  });

  it("should ask the browser inside the given scope, and leave nothing in it", () => {
    fakeTwoDimensionalCanvas([255, 0, 0]);
    const scope = document.createElement("div");
    document.body.append(scope);
    const appendChild = jest.spyOn(scope, "appendChild");

    parseCssColorToRgb("var(--panel-canvas)", scope);

    expect(appendChild).toHaveBeenCalledTimes(1);
    expect(scope.childElementCount).toBe(0);
    scope.remove();
  });

  it("should give black when the browser cannot paint", () => {
    jest.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);

    expect(parseCssColorToRgb("red")).toEqual([0, 0, 0]);
  });
});
