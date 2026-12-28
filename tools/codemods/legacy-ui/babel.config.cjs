module.exports = {
  presets: ["module:@react-native/babel-preset", ["@babel/preset-react", { runtime: "automatic" }]],
  plugins: ["@babel/plugin-transform-export-namespace-from", "react-native-worklets/plugin"],
};
