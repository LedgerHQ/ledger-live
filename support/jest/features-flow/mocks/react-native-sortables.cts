const React = require("react");
const { View } = require("react-native");

const ItemContext = React.createContext(null);

function Grid({ data, keyExtractor, renderItem }) {
  return React.createElement(
    View,
    { testID: "sortable-grid" },
    data.map((item, index) => {
      const itemKey = keyExtractor(item);
      const value = {
        itemKey,
        isActive: { value: false },
        activationAnimationProgress: { value: 0 },
      };
      return React.createElement(
        ItemContext.Provider,
        { key: itemKey, value },
        renderItem({ item, index }),
      );
    }),
  );
}

function Handle({ children }) {
  return React.createElement(View, { testID: "sortable-handle" }, children);
}

function useItemContext() {
  const context = React.useContext(ItemContext);
  if (!context) throw new Error("useItemContext must be used inside a sortable item");
  return context;
}

module.exports = {
  __esModule: true,
  default: { Grid, Handle },
  useItemContext,
};
