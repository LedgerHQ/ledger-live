const React = require("react");

function AnimatedView(props) {
  return React.createElement("View", props, props.children);
}

function makeMutable(initial) {
  return { value: initial };
}

function useSharedValue(initial) {
  const ref = React.useRef(makeMutable(initial));
  return ref.current;
}

function useAnimatedStyle(factory) {
  return factory();
}

function passthroughValue(value) {
  return value;
}

function chainable() {
  const animation = {
    delay: () => animation,
    duration: () => animation,
    easing: () => animation,
  };
  return animation;
}

class Keyframe {
  duration() {
    return this;
  }
}

function LayoutAnimationConfig({ children }) {
  return children;
}

module.exports = {
  __esModule: true,
  css: { create: passthroughValue, keyframes: passthroughValue },
  cubicBezier: () => "cubic-bezier",
  Easing: { bezier: () => passthroughValue },
  default: { View: AnimatedView, Text: "Text" },
  FadeIn: chainable(),
  FadeInUp: chainable(),
  FadeOut: chainable(),
  Keyframe,
  LayoutAnimationConfig,
  LinearTransition: { duration: () => ({}) },
  makeMutable,
  useSharedValue,
  useAnimatedStyle,
  withSpring: passthroughValue,
  withTiming: passthroughValue,
};
