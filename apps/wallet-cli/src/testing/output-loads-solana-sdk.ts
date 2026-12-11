import "../live-common-setup";

await import("../output");
const SOLANA_SDKS = ["/node_modules/@solana/web3.js/", "/node_modules/@solana/kit/"];
const solanaSdkLoaded = Object.keys(require.cache).some(path => {
  const normalisedPath = path.replaceAll("\\", "/");
  return SOLANA_SDKS.some(sdk => normalisedPath.includes(sdk));
});
console.log(solanaSdkLoaded ? "loaded" : "not loaded");
