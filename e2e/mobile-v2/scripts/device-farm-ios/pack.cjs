const { execFileSync } = require("node:child_process");
const fs = require("node:fs");
const { createRequire } = require("node:module");
const path = require("node:path");

const [outputDir, ...specs] = process.argv.slice(2);
if (!outputDir || !specs.length) {
  console.error("Usage: pack.cjs <new output dir> <spec>...");
  process.exit(2);
}

const e2eDir = path.resolve(__dirname, "../..");
const localesDir = "apps/ledger-live-mobile/src/locales";
const packageDir = path.resolve(outputDir, "package");
const packedE2eDir = path.join(packageDir, "e2e/mobile-v2");
const manifest = JSON.parse(fs.readFileSync(path.join(e2eDir, "package.json"), "utf8"));

const isKeptExternal = name =>
  name === "webdriverio" ||
  name === "expect-webdriverio" ||
  (name.startsWith("@wdio/") && name !== "@wdio/appium-service");

const requireFrom = file => createRequire(fs.realpathSync(file));
const requireTsx = requireFrom(
  requireFrom(path.join(e2eDir, "node_modules/@wdio/cli/package.json")).resolve("tsx/package.json"),
);
const esbuild = requireTsx("esbuild");

const NATIVE_MODULE =
  /^(usb|node-hid|bufferutil|utf-8-validate|@serialport\/.*|fsevents|cpu-features|canvas|react-native.*)$/;
const OPTIONAL_MODULE = /^(bufferutil|utf-8-validate)$/;

const nativeModuleStub = name =>
  OPTIONAL_MODULE.test(name)
    ? `throw new Error("optional")`
    : `const fail = () => { throw new Error(${JSON.stringify(`${name} is not packed`)}) };
       module.exports = new Proxy(function () {}, {
         get: (_, key) => (key === "__esModule" ? false : key === "default" ? undefined : fail),
       });`;

const stubNativeModules = {
  name: "stub-native-modules",
  setup(build) {
    const ws = fs.realpathSync(path.join(e2eDir, "node_modules/ws/index.js"));
    build.onResolve({ filter: /^ws$/ }, () => ({ path: ws }));
    build.onResolve({ filter: NATIVE_MODULE }, ({ path: name }) => ({
      path: name,
      namespace: "native",
    }));
    build.onLoad({ filter: /.*/, namespace: "native" }, ({ path: name }) => ({
      contents: nativeModuleStub(name),
      loader: "js",
    }));
  },
};

const COMMONJS_GLOBALS = [
  `import { createRequire as __createRequire } from "node:module";`,
  `import { fileURLToPath as __toPath } from "node:url";`,
  `import { dirname as __toDir } from "node:path";`,
  `const require = __createRequire(import.meta.url);`,
  `const __filename = __toPath(import.meta.url);`,
  `const __dirname = __toDir(__filename);`,
].join("");

// Every bundle lands in one folder as deep as utils/, so paths relative to __dirname still work.
const toEntryName = spec =>
  spec
    .replace(/^.*?specs\//, "")
    .replace(/\.ts$/, "")
    .replaceAll("/", "__");

async function bundleSpecs() {
  const entryPoints = { "wdio.conf": path.join(e2eDir, "config/wdio.ios.device-farm.conf.ts") };
  for (const spec of specs) {
    entryPoints[toEntryName(spec)] = path.join(e2eDir, spec.replace(/^.*?specs\//, "specs/"));
  }
  await esbuild.build({
    entryPoints,
    outdir: path.join(packedE2eDir, "dist"),
    absWorkingDir: e2eDir,
    tsconfig: path.join(e2eDir, "tsconfig.json"),
    alias: { "@e2e-mobile": e2eDir },
    nodePaths: [path.join(e2eDir, "node_modules")],
    bundle: true,
    splitting: true,
    format: "esm",
    platform: "node",
    target: "node22",
    conditions: ["node"],
    minifySyntax: true,
    minifyWhitespace: true,
    loader: { ".node": "empty" },
    external: ["@wdio/*", "webdriverio", "expect-webdriverio"],
    banner: { js: COMMONJS_GLOBALS },
    plugins: [stubNativeModules],
    logLevel: "error",
  });
}

function installRunner() {
  const { name, version, devDependencies } = manifest;
  const dependencies = Object.fromEntries(
    Object.entries(devDependencies).filter(([dependency]) => isKeptExternal(dependency)),
  );
  const packedManifest = { name, version, private: true, type: "module", dependencies };
  fs.writeFileSync(path.join(packedE2eDir, "package.json"), JSON.stringify(packedManifest));
  execFileSync(
    "npm",
    ["install", "--os=darwin", "--cpu=arm64", "--ignore-scripts", "--no-audit", "--no-fund"],
    { cwd: packedE2eDir, stdio: "inherit" },
  );
}

function copyLocales() {
  const repoDir = path.resolve(e2eDir, "../..");
  for (const entry of fs.readdirSync(path.join(repoDir, localesDir), { withFileTypes: true })) {
    const file = path.join(localesDir, entry.name, "common.json");
    if (!entry.isDirectory() || !fs.existsSync(path.join(repoDir, file))) continue;
    fs.mkdirSync(path.join(packageDir, path.dirname(file)), { recursive: true });
    fs.copyFileSync(path.join(repoDir, file), path.join(packageDir, file));
  }
}

function addSpeculinhoCheck() {
  if (!process.env.SPECULINHO_URL) return;
  fs.copyFileSync(
    path.join(__dirname, "check-speculinho.cjs"),
    path.join(packedE2eDir, "check-speculinho.cjs"),
  );
  fs.writeFileSync(path.join(packedE2eDir, "speculinho-url"), process.env.SPECULINHO_URL);
}

async function main() {
  fs.mkdirSync(path.join(packedE2eDir, "userdata"), { recursive: true });
  await bundleSpecs();
  installRunner();
  copyLocales();
  addSpeculinhoCheck();
  const { name, version } = manifest;
  fs.writeFileSync(
    path.join(packageDir, "package.json"),
    JSON.stringify({ name, version, private: true }),
  );
  const archive = `${name}-${version}.tgz`;
  execFileSync("tar", ["-czf", archive, "package"], { cwd: outputDir });
  execFileSync("zip", ["-q0X", "tests.zip", archive], { cwd: outputDir });
}

main().catch(error => {
  console.error(error);
  process.exit(1);
});
