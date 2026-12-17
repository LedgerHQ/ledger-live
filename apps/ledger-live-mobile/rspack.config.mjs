import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import * as Repack from "@callstack/repack";
import rspack from "@rspack/core";
import { ReanimatedPlugin } from "@callstack/repack-plugin-reanimated";
import { ExpoModulesPlugin } from "@callstack/repack-plugin-expo-modules";
import { createRequire } from "node:module";
import { readFileSync, existsSync, readdirSync } from "node:fs";
import { withRozenite } from "@rozenite/repack";

const require = createRequire(import.meta.url);

if (!process.env.RSPACK_LOADER_WORKER_THREADS) {
  const loaderWorkersWithinCpuQuota = Math.max(1, os.availableParallelism() - 1);
  rspack.setGlobalOptions({ workerPool: { maxWorkers: loaderWorkersWithinCpuQuota } });
}

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRootDir = path.resolve(__dirname, "..", "..");

const tsconfig = JSON.parse(readFileSync(path.join(__dirname, "./tsconfig.json"), "utf8"));

const nodeModulesPaths = [
  path.resolve(__dirname, "node_modules"),
  path.resolve(projectRootDir, "node_modules"),
  path.resolve(projectRootDir, "node_modules", ".pnpm"),
  // Skip node_modules/.pnpm/node_modules. Private hoist puts one copy of each
  // package there, and that copy shadows the nested dependency a package
  // actually declared (uint8arrays requires multiformats/basics from v9, while
  // the hoisted copy is v13 and does not export that subpath).
  "node_modules",
];

const packageRootCache = new Map();
const pnpmDir = path.resolve(projectRootDir, "node_modules", ".pnpm");

/**
 * Resolves a file inside a package. Tries require.resolve(package.json) first;
 * if that fails (e.g. pnpm exports), falls back to one-time .pnpm scan per package.
 * Results are cached per package.
 */
function resolvePackageFile(packageName, ...relativePathSegments) {
  let packageRoot = packageRootCache.get(packageName);
  if (packageRoot === undefined) {
    try {
      const pkgJsonPath = require.resolve(`${packageName}/package.json`, {
        paths: nodeModulesPaths,
      });
      packageRoot = path.dirname(pkgJsonPath);
    } catch {
      const subPath = ["node_modules", ...packageName.split("/"), ...relativePathSegments];
      const entries = readdirSync(pnpmDir);
      for (const entry of entries) {
        const candidate = path.join(pnpmDir, entry, ...subPath);
        if (existsSync(candidate)) {
          packageRoot = path.join(pnpmDir, entry, "node_modules", ...packageName.split("/"));
          break;
        }
      }
      if (packageRoot === undefined) {
        throw new Error(
          `Cannot resolve package ${packageName} (tried require.resolve and .pnpm scan in ${pnpmDir})`,
        );
      }
    }
    packageRootCache.set(packageName, packageRoot);
  }
  const resolved = path.join(packageRoot, ...relativePathSegments);
  if (!existsSync(resolved)) {
    throw new Error(
      `Cannot resolve ${path.join(...relativePathSegments)} in package ${packageName} (root: ${packageRoot})`,
    );
  }
  return resolved;
}

const removeStarPath = moduleName => moduleName.replace("/*", "");
const buildTsAlias = (paths = {}) =>
  Object.keys(paths).reduce(
    (acc, moduleName) => ({
      ...acc,
      [removeStarPath(moduleName)]: path.resolve(__dirname, removeStarPath(paths[moduleName][0])),
    }),
    {},
  );

const RSDOCTOR_LINTER = {
  level: "Warn",
  rules: {
    "duplicate-package": ["Warn", { checkVersion: "major", ignore: [] }],
    "loader-performance": ["Warn", { threshold: 8000 }],
    "ecma-version-check": ["Warn", {}],
    "default-import-check": ["Warn", { ignore: [] }],
    "module-mixed-chunks": ["Warn", { ignore: ["node_modules/"] }],
  },
};

function getRsdoctorPlugin() {
  if (!process.env.RSDOCTOR || process.env.RSDOCTOR === "0") return [];
  const { RsdoctorRspackPlugin } = require("@rsdoctor/core");
  const isCI = process.env.CI === "true" || process.env.CI === "1";
  const reportDir = path.join(projectRootDir, "rsdoctor", "mobile");
  // Rsdoctor's loader interceptor crashes on Rspack v2's native resolver
  // ("Given napi value is not an array on NapiResolveOptions.fallback") because of the
  // resolve.fallback object below. Disable loader analysis until a fixed Rsdoctor
  // ships; bundle analysis (the PR report) is unaffected.
  const features = { loader: false };
  // Measurement branch only (beads lp-chf): env switches to time each Rsdoctor cost.
  const isOff = name => process.env[name] === "0";
  if (isOff("RSDOCTOR_PLUGINS")) features.plugins = false;
  const supports = isOff("RSDOCTOR_PARSE_BUNDLE") ? { parseBundle: false } : {};
  const ourRules = isOff("RSDOCTOR_LINTER")
    ? {
        level: "Error",
        rules: Object.fromEntries(Object.keys(RSDOCTOR_LINTER.rules).map(rule => [rule, "off"])),
      }
    : RSDOCTOR_LINTER;
  // cjs-require is a default rule (not in RSDOCTOR_LINTER) that reports ~63k warnings per build.
  const linter = isOff("RSDOCTOR_CJS_REQUIRE")
    ? { ...ourRules, rules: { ...ourRules.rules, "cjs-require": "off" } }
    : ourRules;
  const options = isCI
    ? {
        disableClientServer: true,
        features,
        supports,
        linter,
        output: {
          mode: "brief",
          options: { type: ["json"] },
          reportDir,
        },
      }
    : {
        features,
        linter: RSDOCTOR_LINTER,
        output: {
          mode: "brief",
          options: {
            type: ["html", "json"],
            htmlOptions: { reportHtmlName: "report.html" },
          },
          reportDir,
        },
      };
  return [new RsdoctorRspackPlugin(options)];
}

const withRozeniteUrlFix = rozeniteConfig => {
  return async env => {
    const config = await rozeniteConfig(env);
    if (!config.devServer?.setupMiddlewares) {
      return config;
    }

    const originalSetupMiddlewares = config.devServer.setupMiddlewares;

    return {
      ...config,
      devServer: {
        ...config.devServer,
        setupMiddlewares: (...args) => {
          const [middlewares] = args;
          const result = originalSetupMiddlewares(...args) ?? middlewares;
          result.unshift((req, res, next) => {
            if (req.url?.startsWith("/debugger-frontend/")) {
              const newUrl = req.url.replace("/debugger-frontend/", "/rozenite/");
              res.writeHead(302, { Location: newUrl });
              res.end();
              return;
            }
            next();
          });

          return result;
        },
      },
    };
  };
};

const isDetoxBuild = process.env.DETOX === "1" || (process.env.ENVFILE || "").includes("mock");

const appVersion = JSON.parse(readFileSync(path.join(__dirname, "package.json"), "utf8")).version;

// Detox reuses cached native builds and only swaps the JS bundle, so the native version can be stale
const defineDetoxAppVersion = platform => {
  if (!isDetoxBuild) return "undefined";
  return JSON.stringify(platform === "ios" ? appVersion.split(/[+-]/)[0] : appVersion);
};

const detoxAliases = isDetoxBuild
  ? {
      "@sbaiahmed1/react-native-blur": path.resolve(__dirname, "e2e/mocks/react-native-blur.js"),
    }
  : {};

const hermesNonCompatibleDependencies = [
  "@polkadot/types-codec",
  "@mysten/sui",
  // ethers v6 ships CJS with native private class fields (#field). Repack 5.2.5 fix #1364
  // made SWC own the class-properties transform, but SWC targets node:24 (which supports
  // private fields natively) so it doesn't downlevel them. Hermes for RN 0.81 has no
  // private field support. Route ethers through babel-loader so @react-native/babel-preset
  // applies @babel/plugin-transform-class-properties and compiles them away.
  "ethers",
];

/**
 * Checks if the specified resource file is compatible with hermes-parser following
 * {@link hermesNonCompatibleDependencies}.
 *
 * @param {string} resourcePath
 * Resource file path
 */
function isHermesNonCompatibleDependency(resourcePath) {
  const normalizedPath = resourcePath.replace(/\\/g, "/");
  return hermesNonCompatibleDependencies.some(pkgName => normalizedPath.includes(pkgName));
}

// Rozenite's network plugin reassigns this module's `fetch` export, which rspack exposes as a read-only getter when it stays ESM
const expoFetchModule = /[\\/]expo[\\/]src[\\/]winter[\\/]fetch[\\/]fetch\.ts$/;

export default withRozeniteUrlFix(
  withRozenite(
    Repack.defineRspackConfig(env => {
      const { mode, platform } = env;

      const isRsdoctor = process.env.RSDOCTOR && process.env.RSDOCTOR !== "0";
      return {
        mode,
        context: __dirname,
        entry: "./index.js",
        // Mobile uses a single Hermes bytecode bundle — async chunks are not supported
        // and hurt performance with Hermes. Disable async chunk creation globally.
        // When running rsdoctor, also emit main bundle as .js so it's counted as JavaScript (not Other)
        output: { asyncChunks: false, ...(isRsdoctor && { filename: "[name].js" }) },
        // Repack 5.2.5 forces Terser for rspack ≥1.5.0 (getMinimizerConfig.js shouldUseTerserForRspack)
        // as a workaround for a SwcJsMinimizerRspackPlugin regression in rspack 1.5.0. That regression
        // was fixed in later rspack releases. Terser fails on native private class fields (#field) present
        // in dependencies (e.g. ethers@6). Override with SwcJsMinimizerRspackPlugin which handles them.
        optimization: {
          minimizer: [
            new rspack.SwcJsMinimizerRspackPlugin({
              test: /\.(js|(js)?bundle)(\?.*)?$/i,
              extractComments: false,
              minimizerOptions: {
                format: {
                  comments: false,
                },
              },
            }),
          ],
        },
        resolve: {
          ...Repack.getResolveOptions(platform, {
            enablePackageExports: true,
            preferNativePlatform: true,
          }),
          modules: nodeModulesPaths,
          alias: {
            ...buildTsAlias(tsconfig.compilerOptions.paths),
            ...detoxAliases,
            // Packages with malformed exports field (missing "." subpath) - resolve to browser entry
            "@aptos-labs/aptos-client": resolvePackageFile(
              "@aptos-labs/aptos-client",
              "dist",
              "browser",
              "index.browser.mjs",
            ),
            "rpc-websockets": resolvePackageFile("rpc-websockets", "dist", "index.browser.mjs"),
            // Segment, hiero and coin-evm still import it; route them to the expo-crypto shim (LIVE-37309)
            "react-native-get-random-values": path.resolve(
              __dirname,
              "src/getRandomValuesPolyfill.ts",
            ),
            // RNFB modules import it through `exports`, whose `*.js` target skips platform
            // resolution and pulls in the web build, which needs the uninstalled `firebase` SDK.
            // Tools that load this config without a platform (knip) skip it.
            ...(platform && {
              "@react-native-firebase/app/dist/module/internal/nativeModule$": resolvePackageFile(
                "@react-native-firebase/app",
                "dist",
                "module",
                "internal",
                `nativeModule.${platform}.js`,
              ),
            }),
          },
          fallback: {
            ...require("node-libs-react-native"),
            // react-native-crypto needs the RNRandomBytes native module; crypto-browserify uses crypto.getRandomValues (LIVE-21311)
            crypto: require.resolve("crypto-browserify"),
            fs: false,
            net: require.resolve("react-native-tcp-socket"),
            tls: false,
            child_process: false,
            cluster: false,
            dgram: false,
            dns: false,
            readline: false,
            module: false,
            repl: false,
            vm: false,
          },
        },
        module: {
          rules: [
            // Use standard babel-loader for packages that can't be parsed by hermes-parser before transform
            // like @polkadot/types-codec packages that contains unimplemented syntax - static blocks
            {
              test: /\.[cm]?[jt]sx?$/,
              include: isHermesNonCompatibleDependency,
              type: "javascript/auto",
              use: {
                loader: "babel-loader",
                options: {
                  configFile: path.resolve(__dirname, "./babel.config.js"),
                  babelrc: false,
                },
              },
              resolve: { fullySpecified: false },
            },
            {
              test: expoFetchModule,
              type: "javascript/auto",
              use: {
                loader: "babel-loader",
                options: {
                  configFile: path.resolve(__dirname, "./babel.config.js"),
                  babelrc: false,
                  caller: { supportsStaticESM: false },
                },
              },
              resolve: { fullySpecified: false },
            },
            // Default rule for all other files (exclude Polkadot packages)
            {
              test: /\.[cm]?[jt]sx?$/,
              exclude: [isHermesNonCompatibleDependency, expoFetchModule],
              type: "javascript/auto",
              use: {
                loader: "@callstack/repack/babel-swc-loader",
                parallel: true,
                options: {
                  lazyImports: true,
                  module: {
                    lazy: true,
                  },
                },
              },
              resolve: { fullySpecified: false },
            },
            ...Repack.getAssetTransformRules(),
            {
              test: /\.lottie$/,
              use: {
                loader: "@callstack/repack/assets-loader",
                options: {
                  lazyImports: true,
                },
              },
            },
          ],
        },
        plugins: [
          new Repack.RepackPlugin({
            logger: false,
          }),
          new ReanimatedPlugin({
            unstable_disableTransform: true,
          }),
          new ExpoModulesPlugin(),
          new rspack.ProvidePlugin({
            TextDecoder: ["text-encoding-polyfill", "TextDecoder"],
          }),
          ...getRsdoctorPlugin(),
          new rspack.DefinePlugin({
            "process.env.DETOX_APP_VERSION": defineDetoxAppVersion(platform),
            // expo/fetch needs ReadableStream, which Hermes lacks, and breaks Detox sync (wix/Detox#4973)
            "process.env.EXPO_PUBLIC_USE_RN_FETCH": JSON.stringify("1"),
          }),
        ],
        stats: "errors-warnings",
        infrastructureLogging: { level: "warn" },
        devServer: {
          host: "local-ip",
          hot: true,
        },
      };
    }),
    {
      enabled: process.env.WITH_ROZENITE === "true",
    },
  ),
);
