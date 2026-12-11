# @shared/ui-glow

> [!CAUTION]
> **Status: UNSTABLE**. New package, in trial (tech radar "Shader Effects", DLS ADR 026).

An animated GPU glow with film grain, for full-screen backgrounds: a glow at the top and one at the bottom. On mobile it is a native Fabric view (Metal on iOS, OpenGL ES 2.0 on Android), so no JS runs per frame. On web it is a WebGL canvas.

## Entries

| Entry | Status |
| --- | --- |
| `@shared/ui-glow/native` | React Native implementation (`src/native/`) |
| `@shared/ui-glow/web` | Web implementation (`src/web/`): a WebGL canvas that runs the same GLSL, with the same props contract (`src/Glow.types.ts`) |

## Usage

```tsx
import { Glow } from "@shared/ui-glow/native"; // or "@shared/ui-glow/web"

<Glow showTop={!isDone} showBottom={isDone} delayMs={300} fallback={<StaticGlow />} />
```

On web, `Glow` fills its parent: the parent must be positioned (`position: relative`).

- `showTop` / `showBottom`: the glow at each edge (default: top only). The first value shows at once, with no fade. A later change waits `delayMs`, then takes 1 s. Both glows fade (ease in and out) at the same time, so a swap is a crossfade.
- `canvasColor`: the screen color behind the glow (default black). Pass the theme canvas (Lumen `bg.canvas`). On a dark canvas the glow is added as light. On a light canvas it tints the canvas with lavender (`#D4A0FF`, at most 25%, so it stays light), as in the light mode design. On web any CSS color works, `var(--…)` included: it is read when the props change.
- `params`: overrides of `GLOW_DEFAULTS`, the knobs from the designer's playground (`GlowParams`).
- `fallback`: a static glow, shown only if the shader cannot run. On web that means no WebGL context, a shader compile error, or a lost context that does not come back within 2 s. If that context comes back later, the glow shows again.
- `testID`: the native `testID`, or `data-testid` on web.

Each glow keeps its height and only drifts side to side. Reduce motion (the OS setting, `prefers-reduced-motion` on web) stops the clock and makes fades instant.

## How it works

| Part | File |
| --- | --- |
| Shader, source of truth (GLSL ES 1.00) | `android/src/main/assets/uiglow/glow.glsl` |
| Metal port (keep in sync) | `ios/glow.msl` |
| Codegen spec | `src/native/specs/GlowViewNativeComponent.ts` |
| iOS view (`MTKView`) | `ios/RCTGlowView.mm` |
| Android view (`GLSurfaceView`) | `android/src/main/java/com/ledger/uiglow/` |
| Web shader copy (keep in sync) | `src/web/glowShader.ts` |
| Web canvas | `src/web/Glow.web.tsx`, `glowEngine.ts` (loop, size, lost context), `glowRenderer.ts` (WebGL calls), `glowState.ts` (fades, clock) |

- The shaders ship with the app, not with JS: a shader change needs a native rebuild. They compile at runtime. iOS compiles `glow.msl` (from `SharedUiGlow.bundle`) once per app run. Android reads `glow.glsl` from its assets once per app run, but compiles it for each glow view (each GL context), which is cheap. iOS could precompile it, but since Xcode 26 that needs the Metal Toolchain download on every machine and CI runner. The glow shows at once when it is ready, with no fade.
- Each param is its own typed native prop (`glowIntensity`, `glowWidth`, …), set by name: a named field on iOS, a named `vec4` group on Android (`uLook`, `uShape`, `uTone`). `shaders.native.test.ts` checks that both shaders read each param from the field that the native code fills.
- Both glows are drawn in one GPU pass; a hidden glow is skipped.
- Pixel ratio is capped at 2. Rendering stops when the view leaves the window.
- Never name a native prop like a View or Yoga prop (`position`, `top`, `bottom`, `width`, `opacity`…): Fabric reads them as layout or view props. That is why the params are prefixed with `glow`.

### Read the native code

The same 4 steps on both platforms:

```
React props ──► 1. store props ──► 2. start fades ──► 3. each frame: clock + fades ──► 4. shader
```

| Step | iOS (`RCTGlowView.mm`) | Android (`uiglow/*.kt`) |
| --- | --- | --- |
| 1. Store props | `updateProps` → `copyDesignParams` | `GlowViewManager` setters → `GlowView.params` |
| 2. Start fades | `showTop:bottom:afterMs:` | `applyProps` → `fadeTo` |
| One glow's opacity | `struct GlowFade` | `GlowFade.kt` |
| Compile the shader once | `GlowLoadPipeline` → `GlowCompilePipeline` | `GlowShader.build` |
| 3. Each frame | `drawInMTKView` → `moveClock` | `GlowRenderer.onDrawFrame` → `moveClock` |
| 4. Send values to the shader | `uniformsFor:` (struct `GlowUniforms`) | `setUniforms` (class `GlowUniforms`) |

### Web

- `src/web/glowShader.ts` is a copy of `glow.glsl`, compiled with `#define VERTEX` and `#define FRAGMENT` (GLSL ES 1.00, so WebGL1 runs it). `shaders.web.test.ts` fails when its uniforms, param slots or code drift from `glow.glsl`. After a shader change, copy the new `glow.glsl` into it.
- The canvas draws 1 pixel per point, even on a 2x screen: the glow is soft, and the grain is sized in points, so the browser scales it up with no visible change, for about 3 times less GPU work. The canvas fills its parent and follows its size (`ResizeObserver`). It takes no pointer events and is hidden from assistive technologies.
- An unmount stops the loop and frees the program and the buffer. The context is not forced to be lost: React may start the glow again on the same canvas (Strict Mode), and a lost context cannot be reused. A hidden tab frees the program, the buffer and the context (`WEBGL_lose_context`), and takes them back when the tab shows again. The fades keep their time.
- While no fade runs, the loop draws at most 30 frames a second: the glow moves slowly. A fade draws every frame. A change of props, size or screen draws the next frame at once.
- With reduce motion the loop sleeps once nothing fades. A change of props or size draws one frame.

The native code started from [benchmark-shader-solutions](https://github.com/gre/benchmark-shader-solutions) (`rn-native-compatible-dynamic`).

## Native setup

None. The app lists `@shared/ui-glow` in its `package.json`; autolinking finds the podspec (`SharedUiGlow`) and the Android library (`com.ledger.uiglow`). Codegen runs during `pod install` and the Gradle build.
