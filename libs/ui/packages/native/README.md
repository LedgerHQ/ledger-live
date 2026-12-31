# `@ledgerhq/native-ui`

> [!WARNING]
> **Status: DEPRECATED** — Deprecated. Migrate to `@ledgerhq/lumen-ui-rnative`.

[![npm](https://img.shields.io/npm/v/@ledgerhq/native-ui)](https://www.npmjs.com/package/@ledgerhq/native-ui)
### Design and interface resources for React Native

#### This internal package contains [React Native](https://reactnative.dev/) components and styles built on top of our design system and used internally at [Ledger](https://www.ledger.com/).

## Usage

### Theme

The components read their theme from styled-components. Build it from `defaultTheme` and `palettes`, then provide it once at the root:

```tsx
import { ThemeProvider } from "styled-components/native";
import { defaultTheme, palettes } from "@ledgerhq/native-ui";

const theme = {
  ...defaultTheme,
  colors: { ...defaultTheme.colors, ...palettes.light, palette: palettes.light },
  theme: "light",
};

function Root({ children }) {
  return <ThemeProvider theme={theme}>{children}</ThemeProvider>;
}
```

Use `palettes.dark` and `theme: "dark"` for the dark theme. Ledger Wallet mobile builds this theme in [`src/StyleProvider.tsx`](../../../../apps/ledger-live-mobile/src/StyleProvider.tsx) and provides it with `StyleProvider` from `@features/platform-style/native`, which also sets up Lumen.

### Components

Import the components from `@ledgerhq/native-ui`.

```tsx
import { Flex, Text } from "@ledgerhq/native-ui";

function Hello() {
  return (
    <Flex flexDirection="column" alignItems="center">
      <Text variant="h1" color="neutral.c100">
        Hello, world!
      </Text>
    </Flex>
  );
}
```

### Fonts

#### Using [Expo](https://expo.dev/)

```sh
expo install expo-font
```

```js
import { useFonts } from "expo-font";

/*
  A higher-order component that will load and provide Ledger fonts to your app.
*/
function FontProvider({ children }) {
  const [fontsLoaded] = useFonts({
    "HMAlphaMono-Medium": require("@ledgerhq/native-ui/src/assets/fonts/alpha/HMAlphaMono-Medium.otf"),
    "Inter-Medium": require("@ledgerhq/native-ui/src/assets/fonts/inter/Inter-Medium.otf"),
    "Inter-SemiBold": require("@ledgerhq/native-ui/src/assets/fonts/inter/Inter-SemiBold.otf"),
    "Inter-Bold": require("@ledgerhq/native-ui/src/assets/fonts/inter/Inter-Bold.otf"),
  });

  if (!fontsLoaded) {
    return null;
  }

  return children;
}
```

#### React Native - Bare

Add the paths in the `react-native.config.js` file:

```js
module.exports = {
  assets: [
    "node_modules/@ledgerhq/native-ui/src/assets/fonts/alpha",
    "node_modules/@ledgerhq/native-ui/src/assets/fonts/inter",
  ],
};
```

Then run the following command to add the required native code:

```
npx react-native link
```
