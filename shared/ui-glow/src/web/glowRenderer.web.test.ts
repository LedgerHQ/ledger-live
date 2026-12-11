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

  it("should unbind the program before deleting it, so the GPU frees it at once", () => {
    const { gl, mocks } = createMockGl();
    const renderer = createGlowRenderer(gl);
    mocks.useProgram.mockClear();

    renderer.release();

    expect(mocks.useProgram).toHaveBeenCalledWith(null);
    expect(mocks.useProgram.mock.invocationCallOrder[0]).toBeLessThan(
      mocks.deleteProgram.mock.invocationCallOrder[0],
    );
  });
});
