# @shared/ui-image

> [!CAUTION]
> **Status: UNSTABLE**. New package, in active development.

Image component for React Native (native only). It wraps
[`expo-image`](https://docs.expo.dev/versions/latest/sdk/image/): apps and features import this
package, never the image library. Swapping the engine changes this package, plus the app's native
dependency and its jest stub (see below).

## Exports

| Export       | Description                                                    |
| ------------ | -------------------------------------------------------------- |
| `Image`      | Renders a remote (`{ uri }`) or bundled (`require(...)`) image |
| `ImageProps` | See below                                                      |

| Prop         | Description                                                            |
| ------------ | ---------------------------------------------------------------------- |
| `source`     | `{ uri: string }` or a bundler asset id                                |
| `style`      | React Native image style                                               |
| `resizeMode` | Required: `"cover"` (fill and crop) or `"contain"` (show it all)       |
| `priority`   | `"normal"` (default) or `"high"`: starts loading earlier (best effort) |

## Usage

```tsx
import { Image } from "@shared/ui-image";

<Image source={{ uri: imageUrl }} style={styles.image} resizeMode="cover" priority="high" />
<Image source={require("./assets/step_1.webp")} style={styles.fill} resizeMode="contain" />
```

## Behavior

- Loaded images stay in the memory and disk caches (`memory-disk`); the `expo-image` default is disk
  only.
- No fade-in transition; no placeholder.

## Autolinking

`expo-image` is an optional peer dependency, and Expo autolinking skips optional peers, so the mobile
app lists `expo-image` itself.

## Testing

`expo-image` needs a native runtime. The mobile app's jest config maps `^expo-image$` to a stub that
renders a plain React Native `Image`. This package's own test mocks `expo-image` and checks the props
it receives.
