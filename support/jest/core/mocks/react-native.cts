// Minimal react-native stub so native tests run in a plain node env without booting the RN
// runtime (whose index.js is Flow-typed ESM). Mapped via moduleNameMapper so it intercepts
// every `react-native` import, including from @testing-library/react-native.
module.exports = {
  Platform: { OS: "ios", select: obj => obj.ios },
  // Native modules a flow imports transitively (react-native-keychain) read this at module eval.
  NativeModules: {
    AppleWalletModule: { openPaymentSetup: jest.fn(() => Promise.resolve()) },
    GoogleWalletModule: { openWallet: jest.fn(() => Promise.resolve()) },
  },
  StyleSheet: {
    create: styles => styles,
    flatten: style => (Array.isArray(style) ? Object.assign({}, ...style) : style || {}),
  },
  View: "View",
  Pressable: "Pressable",
  Text: "Text",
  Image: "Image",
  ScrollView: "ScrollView",
  Keyboard: {
    isVisible: () => false,
    dismiss: () => {},
    // Inert by default; tests that drive the keyboard spy on this and call the listener themselves.
    addListener: () => ({ remove: () => {} }),
  },
  PixelRatio: { get: () => 3 },
  useWindowDimensions: () => ({ width: 390, height: 844, scale: 3, fontScale: 1 }),
  BackHandler: {
    addEventListener: () => ({ remove: () => {} }),
  },
  // Foreground by default; a test that drives the lifecycle overrides addEventListener to keep
  // the listener it is handed.
  AppState: {
    currentState: "active",
    addEventListener: jest.fn(() => ({ remove: jest.fn() })),
  },
  // A test that turns Reduce Motion on mid-screen calls the listener it is handed.
  AccessibilityInfo: {
    addEventListener: jest.fn(() => ({ remove: jest.fn() })),
    isReduceMotionEnabled: jest.fn(() => Promise.resolve(false)),
  },
  Linking: {
    openURL: jest.fn(() => Promise.resolve()),
    sendIntent: jest.fn(() => Promise.resolve()),
    openSettings: jest.fn(() => Promise.resolve()),
  },
};
