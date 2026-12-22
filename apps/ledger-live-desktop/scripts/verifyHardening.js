const fs = require("fs");
const net = require("net");
const os = require("os");
const path = require("path");
const { spawn, execFileSync } = require("child_process");
const { getCurrentFuseWire, FuseV1Options, FuseState } = require("@electron/fuses");

const EXPECTED_FUSES = {
  RunAsNode: false,
  EnableNodeOptionsEnvironmentVariable: false,
  EnableNodeCliInspectArguments: false,
  EnableEmbeddedAsarIntegrityValidation: true,
  OnlyLoadAppFromAsar: true,
};

const FORBIDDEN_ENTITLEMENTS = [
  "com.apple.security.cs.allow-dyld-environment-variables",
  "com.apple.security.cs.disable-library-validation",
];

const APP_BANNER = /^Ledger Wallet \d/m;
const DEBUG_PORT = 9333;
const ATTACK_WINDOW_MS = 8000;
const POLL_MS = 100;

const wait = ms => new Promise(resolve => setTimeout(resolve, ms));

function executablePath(appPath) {
  if (process.platform === "darwin") {
    return path.join(appPath, "Contents", "MacOS", path.basename(appPath, ".app"));
  }
  return appPath;
}

const ZCASH_NODE = path.join(
  "resources",
  "app.asar.unpacked",
  "node_modules",
  "@ledgerhq",
  "zcash-utils-win32-x64-msvc",
  "index.win32-x64-msvc.node",
);

function authenticode(file) {
  const powershell = path.join(
    process.env.SystemRoot ?? "C:\\Windows",
    "System32",
    "WindowsPowerShell",
    "v1.0",
    "powershell.exe",
  );
  const quoted = file.replaceAll("'", "''");
  const script =
    `$s = Get-AuthenticodeSignature -LiteralPath '${quoted}'; ` +
    "[pscustomobject]@{ Status = $s.Status.ToString(); Thumbprint = $s.SignerCertificate.Thumbprint } | ConvertTo-Json -Compress";
  const output = execFileSync(powershell, ["-NoProfile", "-NonInteractive", "-Command", script], {
    encoding: "utf8",
  });
  return JSON.parse(output);
}

function checkWindowsSignatures(exe) {
  if (process.platform !== "win32") return [];
  const zcashNode = path.join(path.dirname(exe), ZCASH_NODE);
  const signatures = [exe, zcashNode].map(file => ({ file, ...authenticode(file) }));
  const invalid = signatures
    .filter(({ Status }) => Status !== "Valid")
    .map(({ file, Status }) => `${path.basename(file)} signature is ${Status}`);
  const [appSignature, zcashSignature] = signatures;
  const mismatch =
    appSignature.Thumbprint !== zcashSignature.Thumbprint
      ? ["the zcash .node is not signed by the same certificate as the app"]
      : [];
  return [...invalid, ...mismatch];
}

async function checkFuses(exe) {
  const wire = await getCurrentFuseWire(exe);
  return Object.entries(EXPECTED_FUSES).flatMap(([name, expected]) => {
    const actual = wire[FuseV1Options[name]] === FuseState.ENABLE;
    return actual === expected ? [] : [`fuse ${name} is ${actual}, expected ${expected}`];
  });
}

function checkEntitlements(appPath) {
  if (process.platform !== "darwin") return [];
  const output = execFileSync("codesign", ["-d", "--entitlements", ":-", appPath], {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
  });
  return FORBIDDEN_ENTITLEMENTS.filter(key => output.includes(key)).map(
    key => `entitlement ${key} is present`,
  );
}

function isPortOpen(port) {
  return new Promise(resolve => {
    const socket = net.connect({ port, host: "127.0.0.1" });
    socket.once("connect", () => {
      socket.destroy();
      resolve(true);
    });
    socket.once("error", () => resolve(false));
  });
}

function run(exe, args, env) {
  const child = spawn(exe, args, {
    env: { ...process.env, ...env },
    stdio: ["ignore", "pipe", "pipe"],
  });
  const state = { output: "", exit: null };
  child.stdout.on("data", chunk => (state.output += chunk));
  child.stderr.on("data", chunk => (state.output += chunk));
  child.once("exit", (code, signal) => (state.exit = { code, signal }));
  state.stop = () => child.kill("SIGKILL");
  return state;
}

async function pollFor(running, probe) {
  const deadline = Date.now() + ATTACK_WINDOW_MS;
  while (Date.now() < deadline) {
    const hit = await probe(running.output);
    if (hit) return hit;
    await wait(POLL_MS);
  }
  return null;
}

async function attack(exe, { name, args = [], env = {}, probe, requireBanner = true }) {
  const running = run(exe, args, env);
  const hit = await pollFor(running, probe);
  await wait(POLL_MS);
  const earlyExit = running.exit;
  running.stop();
  if (hit) return [`attack ${name} had an effect: ${hit}`];
  if (requireBanner && !APP_BANNER.test(running.output)) {
    return [`attack ${name} proves nothing: the app never started (${running.output.trim()})`];
  }
  if (requireBanner && earlyExit) {
    return [
      `attack ${name} proves nothing: the app exited early (${JSON.stringify(earlyExit)}): ${running.output.trim()}`,
    ];
  }
  return [];
}

async function main() {
  const [target, flag] = process.argv.slice(2);
  if (!target || !fs.existsSync(target)) {
    console.error(
      "usage: node scripts/verifyHardening.js <packaged .app or .exe> --use-default-profile",
    );
    process.exit(2);
  }
  if (flag !== "--use-default-profile") {
    console.error(
      "A hardened build refuses --user-data-dir, so this check launches it on the default profile.\n" +
        "Run it on a throwaway machine or runner, with no Ledger Wallet running, and pass --use-default-profile.",
    );
    process.exit(2);
  }
  const appPath = path.resolve(target);
  const exe = executablePath(appPath);

  const scratch = fs.mkdtempSync(path.join(os.tmpdir(), "lwd-hardening-"));
  const redirectedConfig = path.join(scratch, "config");
  fs.mkdirSync(redirectedConfig);

  const failures = [
    ...(await checkFuses(exe)),
    ...checkEntitlements(appPath),
    ...checkWindowsSignatures(exe),
    ...(await attack(exe, {
      name: "no attack (baseline)",
      probe: async out => (/Refusing to start/.test(out) ? "the app refused a plain launch" : null),
    })),
    ...(await attack(exe, {
      name: "ELECTRON_RUN_AS_NODE",
      args: ["-e", `console.log("RUN_AS_NODE_PWNED")`],
      env: { ELECTRON_RUN_AS_NODE: "1" },
      probe: async out => (/^RUN_AS_NODE_PWNED\r?$/m.test(out) ? "script executed as node" : null),
      requireBanner: false,
    })),
    ...(await attack(exe, {
      name: "--inspect",
      args: [`--inspect=${DEBUG_PORT}`],
      probe: async () => ((await isPortOpen(DEBUG_PORT)) ? "inspector port is open" : null),
      requireBanner: false,
    })),
    ...(await attack(exe, {
      name: "--remote-debugging-port",
      args: [`--remote-debugging-port=${DEBUG_PORT}`],
      probe: async () => ((await isPortOpen(DEBUG_PORT)) ? "CDP port is open" : null),
      requireBanner: false,
    })),
    ...(await attack(exe, {
      name: "LEDGER_CONFIG_DIRECTORY",
      env: { LEDGER_CONFIG_DIRECTORY: redirectedConfig },
      probe: async () =>
        fs.readdirSync(redirectedConfig).length > 0 ? "the app used the redirected profile" : null,
    })),
  ];

  fs.rmSync(scratch, { recursive: true, force: true });

  if (failures.length > 0) {
    console.error(`Hardening check failed:\n- ${failures.join("\n- ")}`);
    process.exit(1);
  }
  console.log("Hardening check passed.");
}

main().catch(error => {
  console.error(error);
  process.exit(1);
});
