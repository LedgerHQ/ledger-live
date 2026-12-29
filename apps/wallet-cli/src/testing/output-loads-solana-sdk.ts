import "../live-common-setup";

await import("../output");
const SOLANA_SDK_PATH = /\/node_modules\/@solana(-program)?\//;
const solanaSdkLoaded = Object.keys(require.cache).some(path =>
  SOLANA_SDK_PATH.test(path.replaceAll("\\", "/")),
);
console.log(solanaSdkLoaded ? "loaded" : "not loaded");
