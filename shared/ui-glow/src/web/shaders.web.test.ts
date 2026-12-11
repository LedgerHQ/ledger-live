import { readFileSync } from "fs";
import { join } from "path";
import { GLOW_DEFAULTS } from "../glowParams";
import { createGlowRenderer } from "./glowRenderer";
import { GLOW_SHADER } from "./glowShader";
import { createMockGl } from "./testing/mockGl";

const NATIVE_SHADER = readFileSync(
  join(__dirname, "../../android/src/main/assets/uiglow/glow.glsl"),
  "utf8",
);

const withoutCommentsAndBlankLines = (source: string) =>
  source
    .replace(/\/\/.*$/gm, "")
    .split("\n")
    .map(line => line.trim())
    .filter(Boolean);

const uniformNamesIn = (source: string) =>
  [...source.matchAll(/^uniform\s+\w+\s+(\w+);/gm)].map(([, name]) => name).sort();

describe("web glow shader", () => {
  it("should be the same code as glow.glsl, the native shader", () => {
    expect(withoutCommentsAndBlankLines(GLOW_SHADER)).toEqual(
      withoutCommentsAndBlankLines(NATIVE_SHADER),
    );
  });

  it("should get a value for every uniform that the shader declares", () => {
    const { gl } = createMockGl();

    createGlowRenderer(gl).draw({
      width: 10,
      height: 10,
      pixelRatio: 1,
      seconds: 0,
      fadeTop: 1,
      fadeBottom: 0,
      canvasColor: [0, 0, 0],
      params: GLOW_DEFAULTS,
    });

    const uniformSetters = [gl.uniform1f, gl.uniform2f, gl.uniform3f, gl.uniform4f] as jest.Mock[];
    const uniformsThatGotAValue = uniformSetters
      .flatMap(setter => setter.mock.calls)
      .map(([location]) => location.name)
      .sort();
    expect(uniformsThatGotAValue).toEqual(uniformNamesIn(NATIVE_SHADER));
  });
});
