const React = require("react");

// RNTL text queries only look at "Text" host elements, so any bare string rendered by a
// component that is not itself Text has to be wrapped to stay queryable.
function wrapTextChildren(children) {
  if (typeof children === "string" || typeof children === "number") {
    return React.createElement("Text", undefined, children);
  }
  if (Array.isArray(children)) {
    return children.map((child, index) =>
      typeof child === "string" || typeof child === "number"
        ? React.createElement("Text", { key: `text-${index}` }, child)
        : child,
    );
  }
  return children;
}

function Banner({ children, title, description, primaryAction, secondaryAction, ...props }) {
  return React.createElement(
    "Banner",
    { ...props, title, description, primaryAction, secondaryAction },
    title === undefined ? null : React.createElement("Text", undefined, title),
    description === undefined ? null : React.createElement("Text", undefined, description),
    children,
    primaryAction,
    secondaryAction,
  );
}

function Tag({ label, children, ...props }) {
  return React.createElement(
    "Tag",
    { ...props, label },
    label === undefined ? null : React.createElement("Text", undefined, label),
    wrapTextChildren(children),
  );
}

// Generic Lumen (native) stub: every named export becomes a host element named after the
// component (e.g. Text -> "Text"), so React Native Testing Library text queries still work.
// Hooks (`use*`) return a mutable ref stub. Redirected here via moduleNameMapper — no
// per-component mocks, no peer installs.
const componentCache = new Map();

function mergeRenderProps(render, props) {
  const mergedProps = { ...props };
  for (const [name, handler] of Object.entries(props)) {
    if (
      name.startsWith("on") &&
      typeof handler === "function" &&
      typeof render.props[name] === "function"
    ) {
      mergedProps[name] = event => {
        render.props[name](event);
        handler(event);
      };
    }
  }
  return mergedProps;
}

function makeComponent(prop) {
  return ({ render, children, onPress, ...props }) => {
    if (React.isValidElement(render)) {
      const renderProps = onPress === undefined ? props : { onPress, ...props };
      return React.cloneElement(
        render,
        mergeRenderProps(render, renderProps),
        children ?? render.props.children,
      );
    }

    if (onPress !== undefined) {
      // A Lumen `Button` is a button for the role and disabled queries of RNTL.
      const semantics =
        prop === "Button"
          ? {
              accessible: true,
              accessibilityRole: "button",
              accessibilityState: { disabled: Boolean(props.disabled) },
            }
          : undefined;
      return React.createElement(
        "Pressable",
        { onPress, ...semantics, ...props },
        wrapTextChildren(children),
      );
    }
    return React.createElement(prop, props, wrapTextChildren(children));
  };
}

module.exports = new Proxy(
  { __esModule: true, Banner, Tag },
  {
    get(target, prop) {
      if (prop in target) return target[prop];
      if (typeof prop !== "string") return undefined;
      if (prop === "useTheme") {
        return () => ({
          theme: {
            colors: {
              text: {
                base: "#000000",
                error: "#F87274",
                warning: "#FF9900",
                success: "#6EC85C",
                muted: "#888888",
              },
              bg: {
                muted: "#f5f5f5",
                mutedPressed: "#e0e0e0",
              },
              border: {
                active: "#BBB0FF",
              },
            },
          },
        });
      }
      if (prop.startsWith("use")) {
        return () => ({ current: null });
      }
      if (prop === "Text") {
        if (!componentCache.has("Text")) {
          componentCache.set("Text", ({ children, ...props }) =>
            React.createElement("Text", props, children),
          );
        }
        return componentCache.get("Text");
      }
      if (!componentCache.has(prop)) {
        componentCache.set(prop, makeComponent(prop));
      }
      return componentCache.get(prop);
    },
  },
);
