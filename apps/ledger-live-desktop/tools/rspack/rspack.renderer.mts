import fs from "fs";
import { createRequire } from "module";
import path from "path";
import { datadogRspackPlugin } from "@datadog/rspack-plugin";
import { rspack, type RspackOptions } from "@rspack/core";
import { ReactRefreshRspackPlugin } from "@rspack/plugin-react-refresh";
import ProcessReadGuard from "./processReadGuard.cjs";
import { commonConfig, rootFolder } from "./rspack.common.mts";
import {
  buildRendererEnv,
  buildDotEnvDefine,
  DOTENV_FILE,
  lldRoot,
  getRsdoctorPlugin,
  isRsdoctorEnabled,
} from "./utils.mts";

const require = createRequire(import.meta.url);

// Any other value makes the Datadog build plugin report each build to Datadog.
process.env.BUILD_PLUGINS_ENV = "development";

const rendererCrashHandler = path.resolve(rootFolder, "src", "renderer", "pre.ts");
const rendererProcessShim = path.resolve(rootFolder, "src", "renderer", "bootstrap", "process.ts");
// Node conditions pick the `main` build; resolving avoids pinning the peer-suffixed .pnpm dir name
const resolveFromLib = (lib: string, request: string) =>
  require.resolve(request, { paths: [path.resolve(rootFolder, "..", "..", "libs", lib)] });

export function createRendererConfig(
  mode: "development" | "production",
  options?: { devServer?: boolean },
): RspackOptions {
  const isDev = mode === "development";
  const useDevServer = options?.devServer ?? isDev;
  const devtool = isRsdoctorEnabled() ? false : isDev ? "eval-source-map" : "source-map";

  // Ensure single instance of styled-components (avoid theme context issues)
  const styledComponentsPath = require.resolve("styled-components");

  return {
    ...commonConfig,
    name: "renderer",
    mode,
    target: ["web", "es2022"],
    entry: {
      // Order matters: crash screen, then the process shim, then the app.
      renderer: [
        rendererCrashHandler,
        rendererProcessShim,
        path.resolve(rootFolder, "src", "renderer", "index.ts"),
      ],
    },
    output: {
      ...commonConfig.output,
      filename: "renderer.bundle.js",
      // Otherwise the chunk runtime emits `global[...]`, which the renderer does not have.
      globalObject: "globalThis",
      publicPath: isDev ? "/" : "./",
      assetModuleFilename: "assets/[name]-[hash][ext]",
    },
    devtool,
    resolve: {
      ...commonConfig.resolve,
      // Platform-specific file resolution:
      // .web.tsx/.web.ts are resolved first for desktop platform
      // This enables shared features packages with .web and .native variants
      extensions: process.env.V3
        ? [
            ".v3.tsx",
            ".v3.ts",
            ".web.tsx",
            ".web.ts",
            ".tsx",
            ".ts",
            ".js",
            ".jsx",
            ".json",
            ".lottie",
          ]
        : [
            ".web.tsx",
            ".web.ts",
            ".tsx",
            ".ts",
            ".v3.tsx",
            ".v3.ts",
            ".js",
            ".jsx",
            ".json",
            ".lottie",
          ],
      mainFields: ["browser", "module", "main"],
      aliasFields: ["browser"],
      fallback: {
        crypto: require.resolve("crypto-browserify"),
        stream: require.resolve("readable-stream"),
        string_decoder: require.resolve("string_decoder/"),
        url: require.resolve("url/"),
        path: require.resolve("path-browserify"),
        util: require.resolve("util/"),
        assert: require.resolve("assert/"),
        buffer: require.resolve("buffer/"),
        http: false,
        https: false,
        net: false,
        tls: false,
        zlib: false,
        fs: false,
        child_process: false,
      },
      // Don't require file extensions in imports for ESM modules
      fullySpecified: false,
      // Module resolution paths - needed for features folder to find react, etc.
      modules: [
        path.resolve(lldRoot, "node_modules"),
        path.resolve(lldRoot, "..", "..", "node_modules"),
        "node_modules",
      ],
      alias: {
        ...commonConfig.resolve?.alias,
        LLD: path.resolve(lldRoot, "src", "mvvm"),
        "styled-components": styledComponentsPath,
        // Route `ZCash` to the IPC client in the renderer so the `zcash-utils`
        // .node addon stays out of the bundle: it is hosted in a UtilityProcess,
        // reached over the `zcash:*` channels the main process registers (see
        // `@ledgerhq/coin-zcash/network/ipc/main-host`).
        "@ledgerhq/coin-zcash/network/ZCash$": path.resolve(lldRoot, "src", "renderer", "zcash.ts"),
        // Fix tests/time.js import for TIMEMACHINE feature
        "../../tests/time.js": path.resolve(rootFolder, "tests", "time.ts"),
        "../tests/time": path.resolve(rootFolder, "tests", "time.ts"),
        // @stellar/stellar-sdk: browser field is dist/stellar-sdk.min.js (915KB), main is lib/index.js (smaller, tree-shakeable)
        "@stellar/stellar-sdk": resolveFromLib("ledger-live-common", "@stellar/stellar-sdk"),
        // casper-js-sdk: browser field is dist/lib.web.js (1MB), main is dist/lib.node.js (smaller)
        "casper-js-sdk": resolveFromLib("coin-modules/coin-casper", "casper-js-sdk"),
        // Deduplicate @scure/bip39: multiple versions (1.x from cosmos/casper/filecoin, 2.x from @mysten/sui).
        // V2 is backward-compatible and shares @noble/hashes@2.x already in the bundle
        "@scure/bip39": path.dirname(
          require.resolve("@scure/bip39", {
            paths: [
              fs.realpathSync(
                path.resolve(
                  rootFolder,
                  "..",
                  "..",
                  "libs",
                  "coin-modules",
                  "coin-sui",
                  "node_modules",
                  "@mysten",
                  "sui",
                ),
              ),
            ],
          }),
        ),
      },
    },
    // Ignore specific warnings from polkadot packages
    ignoreWarnings: [/Critical dependency: Accessing import\.meta directly/],
    module: {
      rules: [
        // Fix for ESM modules that don't have file extensions
        {
          test: /\.m?js$/,
          resolve: {
            fullySpecified: false,
          },
        },
        // TypeScript/JavaScript with React support
        {
          test: /\.(ts|tsx)$/,
          include: [
            path.resolve(lldRoot, "src"),
            path.resolve(lldRoot, "tests"),
            path.resolve(lldRoot, "tools"),
            path.resolve(lldRoot, "..", "..", "features"),
            path.resolve(lldRoot, "..", "..", "shared"),
            path.resolve(lldRoot, "..", "..", "devtools"),
            path.resolve(lldRoot, "..", "..", "domain"),
            path.resolve(lldRoot, "..", "..", "libs"),
          ],
          exclude: /node_modules/,
          loader: "builtin:swc-loader",
          options: {
            jsc: {
              parser: {
                syntax: "typescript",
                tsx: true,
              },
              transform: {
                react: {
                  runtime: "automatic",
                  development: isDev,
                  refresh: useDevServer,
                },
              },
              // Target ES2020 to preserve BigInt and other modern features
              target: "es2020",
            },
          },
          type: "javascript/auto",
        },
        {
          test: /\.(js|jsx)$/,
          // Exclude node_modules AND already-compiled lib/lib-es directories from workspace packages
          exclude: [/node_modules/, /lib-es/, /\/lib\//],
          loader: "builtin:swc-loader",
          options: {
            jsc: {
              parser: {
                syntax: "ecmascript",
                jsx: true,
              },
              transform: {
                react: {
                  runtime: "automatic",
                  development: isDev,
                  refresh: useDevServer,
                },
              },
              // Target ES2020 to preserve BigInt and other modern features
              target: "es2020",
            },
          },
          type: "javascript/auto",
        },
        // CSS - using PostCSS for Tailwind CSS processing
        {
          test: /\.css$/,
          use: ["postcss-loader"],
          type: "css/auto",
        },
        // Font files
        {
          test: /\.(woff|woff2|eot|ttf|otf)$/,
          type: "asset/resource",
          generator: {
            filename: "assets/[name]-[hash][ext]",
          },
        },
        // Media files
        {
          test: /\.(webm|mp4)$/,
          type: "asset/resource",
          generator: {
            filename: "assets/[name]-[hash][ext]",
          },
        },
        // Image files
        {
          test: /\.(png|jpg|jpeg|gif|svg|webp)$/,
          type: "asset/resource",
          generator: {
            filename: "assets/[name]-[hash][ext]",
          },
        },
        // .lottie files (dotLottie) - emit as asset, import returns URL
        {
          test: /\.lottie$/,
          type: "asset/resource",
          generator: {
            filename: "assets/[name]-[hash][ext]",
          },
        },
        {
          test: /\.js$/,
          include:
            /[\\/]node_modules[\\/](assert|vfile|path-browserify|randombytes|randomfill|eventsource|icon-sdk-js|util)[\\/]/,
          use: [path.resolve(import.meta.dirname, "processShimLoader.cjs")],
        },
      ],
    },
    plugins: [
      ...getRsdoctorPlugin("renderer"),
      new rspack.DefinePlugin({
        ...buildRendererEnv(mode),
        ...buildDotEnvDefine(DOTENV_FILE),
        // Set by src/renderer/bootstrap/process.ts.
        "process.env": "globalThis.__LLD_PROCESS_ENV__",
        "process.platform": "globalThis.__LLD_PROCESS_PLATFORM__",
        "process.mas": "globalThis.__LLD_PROCESS_MAS__",
        "process.windowsStore": "globalThis.__LLD_PROCESS_WINDOWS_STORE__",
        "process.type": JSON.stringify("renderer"),
        "process.release": "undefined",
        "process.browser": "true",
        global: "globalThis",
      }),
      new rspack.ProvidePlugin({
        Buffer: ["buffer", "Buffer"],
      }),
      new rspack.HtmlRspackPlugin({
        template: path.resolve(rootFolder, "src", "renderer", "index.html"),
        filename: "index.html",
        title: "Ledger Wallet",
        inject: "body",
        scriptLoading: "defer",
      }),
      // React Fast Refresh for development
      ...(useDevServer ? [new ReactRefreshRspackPlugin()] : []),
      ...(devtool === "source-map" ? [new ProcessReadGuard()] : []),
      // Profiles keep raw file:// script URLs: Datadog matches their source maps by debug ID only.
      ...(devtool === "source-map"
        ? [datadogRspackPlugin({ sourcemaps: { debugId: true }, enableGit: false })]
        : []),
    ],
    optimization: {
      minimize: !isDev,
    },
    stats: isDev ? "errors-warnings" : "normal",
    experiments: {
      css: true,
    },
  };
}

export default createRendererConfig;
