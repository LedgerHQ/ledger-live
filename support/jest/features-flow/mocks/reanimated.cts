const React = require("react");

function AnimatedView(props) {
  return React.createElement("View", props, props.children);
}

function makeMutable(initial) {
  return {
    value: initial,
    get() {
      return this.value;
    },
    set(value) {
      this.value = value;
    },
  };
}

function useSharedValue(initial) {
  const ref = React.useRef(makeMutable(initial));
  return ref.current;
}

function AnimatedScrollView(props) {
  return React.createElement("ScrollView", props, props.children);
}

function createAnimatedComponent(Component) {
  return ({ animatedProps, ...props }) =>
    React.createElement(Component, { ...props, ...animatedProps });
}

// Animated styles, props and reactions run on render only, so a test re-renders after it scrolls.
function useAnimatedStyle(factory) {
  return factory();
}

function useAnimatedReaction(prepare, react) {
  const previous = React.useRef(null);
  const current = prepare();
  if (current !== previous.current) {
    react(current, previous.current);
    previous.current = current;
  }
}

function useAnimatedScrollHandler(handler) {
  const onScroll = typeof handler === "function" ? handler : handler.onScroll;
  return event => onScroll?.(event.nativeEvent);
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
  cancelAnimation: jest.fn(),
  cubicBezier: () => "cubic-bezier",
  Easing: { bezier: () => passthroughValue, linear: passthroughValue },
  default: {
    View: AnimatedView,
    ScrollView: AnimatedScrollView,
    Text: "Text",
    createAnimatedComponent,
  },
  FadeIn: chainable(),
  FadeInUp: chainable(),
  FadeOut: chainable(),
  Keyframe,
  LayoutAnimationConfig,
  LinearTransition: { duration: () => ({}) },
  makeMutable,
  ReduceMotion: { System: "system", Always: "always", Never: "never" },
  useSharedValue,
  useAnimatedProps: useAnimatedStyle,
  useAnimatedReaction,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  withDelay: jest.fn((_delayMs, animation) => animation),
  withRepeat: jest.fn(passthroughValue),
  withSpring: passthroughValue,
  withTiming: jest.fn(passthroughValue),
};
