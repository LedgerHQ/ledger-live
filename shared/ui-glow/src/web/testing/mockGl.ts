export function createMockGl() {
  let isLost = false;
  const loseContext = {
    loseContext: jest.fn(() => {
      isLost = true;
    }),
    restoreContext: jest.fn(() => {
      isLost = false;
    }),
  };
  const mocks = {
    createShader: jest.fn(() => ({})),
    shaderSource: jest.fn(),
    compileShader: jest.fn(),
    getShaderParameter: jest.fn(() => true),
    getShaderInfoLog: jest.fn(() => ""),
    deleteShader: jest.fn(),
    createProgram: jest.fn(() => ({})),
    attachShader: jest.fn(),
    linkProgram: jest.fn(),
    getProgramParameter: jest.fn(() => true),
    getProgramInfoLog: jest.fn(() => ""),
    deleteProgram: jest.fn(),
    getUniformLocation: jest.fn((_program: unknown, name: string) => ({ name })),
    getAttribLocation: jest.fn(() => 0),
    useProgram: jest.fn(),
    createBuffer: jest.fn(() => ({})),
    bindBuffer: jest.fn(),
    bufferData: jest.fn(),
    deleteBuffer: jest.fn(),
    enableVertexAttribArray: jest.fn(),
    vertexAttribPointer: jest.fn(),
    viewport: jest.fn(),
    uniform1f: jest.fn(),
    uniform2f: jest.fn(),
    uniform3f: jest.fn(),
    uniform4f: jest.fn(),
    drawArrays: jest.fn(),
    getExtension: jest.fn(() => loseContext),
    isContextLost: jest.fn(() => isLost),
  };
  const gl = {
    VERTEX_SHADER: 1,
    FRAGMENT_SHADER: 2,
    COMPILE_STATUS: 3,
    LINK_STATUS: 4,
    ARRAY_BUFFER: 5,
    STATIC_DRAW: 6,
    FLOAT: 7,
    TRIANGLES: 8,
    ...mocks,
  };
  const setLost = (lost: boolean) => {
    isLost = lost;
  };
  return { gl: gl as unknown as WebGLRenderingContext, mocks, loseContext, setLost };
}
