import type { GlowParams } from "../glowParams";
import { GLOW_SHADER } from "./glowShader";
import type { Rgb } from "./canvasColor";

export type GlowFrame = Readonly<{
  width: number;
  height: number;
  pixelRatio: number;
  seconds: number;
  fadeTop: number;
  fadeBottom: number;
  canvasColor: Rgb;
  params: GlowParams;
}>;

export type GlowRenderer = Readonly<{
  draw: (frame: GlowFrame) => void;
  release: () => void;
}>;

const UNIFORMS = [
  "uRes",
  "uTime",
  "uDpr",
  "uFadeTop",
  "uFadeBottom",
  "uCanvas",
  "uLook",
  "uShape",
  "uTone",
  "uTopReach",
  "uCeiling",
] as const;

type UniformName = (typeof UNIFORMS)[number];

const TRIANGLE_COVERING_THE_SCREEN = new Float32Array([-1, -1, 3, -1, -1, 3]);

function compileShader(gl: WebGLRenderingContext, type: number, stage: "VERTEX" | "FRAGMENT") {
  const shader = gl.createShader(type);
  if (!shader) throw new Error("Cannot create a shader");
  gl.shaderSource(shader, `#define ${stage}\n${GLOW_SHADER}`);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    const log = gl.getShaderInfoLog(shader) ?? "";
    gl.deleteShader(shader);
    throw new Error(`${stage.toLowerCase()} shader: ${log}`);
  }
  return shader;
}

export function createGlowRenderer(gl: WebGLRenderingContext): GlowRenderer {
  const program = gl.createProgram();
  const buffer = gl.createBuffer();
  const shaders: WebGLShader[] = [];
  const releaseResources = () => {
    shaders.forEach(shader => gl.deleteShader(shader));
    gl.deleteProgram(program);
    gl.deleteBuffer(buffer);
  };

  try {
    for (const [shaderType, stage] of [
      [gl.VERTEX_SHADER, "VERTEX"],
      [gl.FRAGMENT_SHADER, "FRAGMENT"],
    ] as const) {
      shaders.push(compileShader(gl, shaderType, stage));
    }
    shaders.forEach(shader => gl.attachShader(program, shader));
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      throw new Error(`link: ${gl.getProgramInfoLog(program) ?? ""}`);
    }
  } catch (error) {
    releaseResources();
    throw error;
  }

  const uniforms = {} as Record<UniformName, WebGLUniformLocation | null>;
  for (const name of UNIFORMS) uniforms[name] = gl.getUniformLocation(program, name);
  const position = gl.getAttribLocation(program, "aPos");

  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, TRIANGLE_COVERING_THE_SCREEN, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(position);
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);

  return {
    draw: ({ width, height, pixelRatio, seconds, fadeTop, fadeBottom, canvasColor, params }) => {
      gl.viewport(0, 0, width, height);
      gl.uniform2f(uniforms.uRes, width, height);
      gl.uniform1f(uniforms.uTime, seconds);
      gl.uniform1f(uniforms.uDpr, pixelRatio);
      gl.uniform1f(uniforms.uFadeTop, fadeTop);
      gl.uniform1f(uniforms.uFadeBottom, fadeBottom);
      gl.uniform3f(uniforms.uCanvas, canvasColor[0], canvasColor[1], canvasColor[2]);
      gl.uniform4f(
        uniforms.uLook,
        params.intensity,
        params.opacity,
        params.grain,
        params.grainSize,
      );
      gl.uniform4f(uniforms.uShape, params.chroma, params.softness, params.width, params.reach);
      gl.uniform4f(uniforms.uTone, params.dark, params.spreadX, params.balance, params.contrast);
      gl.uniform1f(uniforms.uTopReach, params.topReach);
      gl.uniform1f(uniforms.uCeiling, params.ceiling);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    release: releaseResources,
  };
}
