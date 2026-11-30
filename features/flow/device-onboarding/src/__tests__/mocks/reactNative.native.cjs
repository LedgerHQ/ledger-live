const reactNative = jest.requireActual("@support/jest/shared/mocks/react-native");

module.exports = {
  ...reactNative,
  // The glow is a codegen native view: render it as a plain host component.
  codegenNativeComponent: name => name,
  // The karaoke reads each new line out loud for screen readers.
  AccessibilityInfo: { announceForAccessibility: () => undefined },
};
