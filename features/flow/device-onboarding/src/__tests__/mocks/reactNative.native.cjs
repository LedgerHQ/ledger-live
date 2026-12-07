const React = require("react");
const reactNative = jest.requireActual("@support/jest/shared/mocks/react-native");

// An image is a host element that also exposes the asset resolver the animations call.
function Image(props) {
  return React.createElement("Image", props);
}
Image.resolveAssetSource = () => undefined;

module.exports = {
  ...reactNative,
  Image,
  // The glow is a codegen native view: render it as a plain host component.
  codegenNativeComponent: name => name,
  // The karaoke reads each new line out loud for screen readers.
  AccessibilityInfo: { announceForAccessibility: () => undefined },
};
