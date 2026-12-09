import { createGlowRenderer } from "./glowRenderer";
import { createMockGl } from "./testing/mockGl";

describe("createGlowRenderer", () => {
  it("should delete both shaders when only the fragment shader fails to compile", () => {
    const { gl, mocks } = createMockGl();
    const vertexShader = { stage: "vertex" };
    const fragmentShader = { stage: "fragment" };
    mocks.createShader.mockReturnValueOnce(vertexShader).mockReturnValueOnce(fragmentShader);
    mocks.getShaderParameter.mockReturnValueOnce(true).mockReturnValueOnce(false);

    expect(() => createGlowRenderer(gl)).toThrow("fragment shader");

    expect(mocks.deleteShader).toHaveBeenCalledWith(vertexShader);
    expect(mocks.deleteShader).toHaveBeenCalledWith(fragmentShader);
    expect(mocks.deleteProgram).toHaveBeenCalledTimes(1);
    expect(mocks.deleteBuffer).toHaveBeenCalledTimes(1);
  });
});
