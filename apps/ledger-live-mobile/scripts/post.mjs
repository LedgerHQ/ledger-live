#!/usr/bin/env zx
import "zx/globals";
import { createHash } from "crypto";
import { existsSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "fs";
import { join } from "path";

function computeMetaHash(paths, inputHash) {
  const hash = inputHash ? inputHash : createHash("sha1");
  for (const path of paths) {
    const statInfo = statSync(path);
    if (statInfo.isDirectory()) {
      const directoryEntries = readdirSync(path, { withFileTypes: true });
      const fullPaths = directoryEntries.map(e => join(path, e.name));
      // recursively walk sub-folders
      computeMetaHash(fullPaths, hash);
    } else {
      const statInfo = statSync(path);
      // compute hash string name:size:mtime
      const fileInfo = `${path}:${statInfo.size}:${statInfo.mtimeMs}`;
      hash.update(fileInfo);
    }
  }
  // if not being called recursively, get the digest and return it as the hash result
  if (!inputHash) {
    return hash.digest().toString("base64");
  }
  return;
}

function compareHashes(cacheFile = {}, current = {}) {
  if (!cacheFile || !current) return false;
  return (
    cacheFile.lock === current.lock &&
    cacheFile.podsHash === current.podsHash &&
    cacheFile.pkg === current.pkg
  );
}

function getCache(path) {
  const exists = existsSync(path);

  if (exists) {
    const file = readFileSync(path);
    const json = JSON.parse(file);
    return json;
  }

  return null;
}

function runHashChecks(writeCache = false) {
  const pods = join(__dirname, "..", "ios", "Pods");
  const lock = join(__dirname, "..", "ios", "Podfile.lock");
  const pkg = join(__dirname, "..", "package.json");

  if (!existsSync(pods)) return false;

  const podsHash = computeMetaHash([pods]);
  const lockHash = computeMetaHash([lock]);
  const packageHash = computeMetaHash([pkg]);
  const cachePath = join(__dirname, "..", "ios", ".podhash.json");

  const result = {
    lock: lockHash,
    pod: podsHash,
    pkg: packageHash,
  };

  const cache = getCache(cachePath);

  if (!cache || writeCache) {
    try {
      const data = JSON.stringify(result);
      writeFileSync(cachePath, data);
    } catch (error) {
      echo(chal.red(error));
      return false;
    }

    return false;
  }

  return compareHashes(cache, result);
}

$.verbose = true; // everything works like in v7

if (os.platform() === "win32") {
  usePowerShell();
}

cd(path.join(__dirname, ".."));

const syncFamilies = async () => await $`zx ./scripts/sync-families-dispatch.mjs`;

const final = async () => {
  // Create the dev .env file with APP_NAME if it doesn't exist
  const exists = existsSync(".env");
  if (!exists) {
    const str = `APP_NAME="LL [DEV]"
ANALYTICS_TOKEN=ICid4O5K4AE2Utbv1ZT5CLmZalVWz8V9
BRAZE_ANDROID_API_KEY="68278ab6-c8b3-415e-8ba8-dae96c83d6ff"
BRAZE_IOS_API_KEY="c8445d15-340f-4689-8524-4c01aa468a8b"
BRAZE_CUSTOM_ENDPOINT="sdk.fra-02.braze.eu"`;
    await fs.promises.writeFile(".env", str, "utf8");
  }

  if (os.platform() === "darwin") {
    try {
      await which("bundle");
      try {
        await $`bundle install`;
      } catch (error) {
        echo(chalk.red(error));
      }
    } catch (error) {
      echo(
        chalk.red("Error: `bundle` command is missing. Please install Bundler. https://bundler.io"),
      );
    }
  }

  let hashesAreEquals = false;
  try {
    hashesAreEquals = runHashChecks();
    if (hashesAreEquals) {
      echo(chalk.green("Pods hashes are equal, skipping Pods install"));
    } else {
      echo(chalk.yellow("Pods hashes are not in sync, installing Pods"));
    }
  } catch (error) {
    echo(chalk.red(error));
  }

  if (os.platform() === "darwin" && !process.env["SKIP_BUNDLE_CHECK"] && !hashesAreEquals) {
    cd("ios");
    try {
      await installPodsWithRecovery();
      try {
        runHashChecks(true);
      } catch (error) {
        echo(chalk.red(error));
      }
    } catch (error) {
      const message = formatPodInstallFailure(error);
      echo(chalk.red(message));

      if (process.env.CI && process.env["GITHUB_OUTPUT"]) {
        const output = process.env["GITHUB_OUTPUT"];
        const data = `error<<GHA_OUTPUT_DELIMITER\n${message}\nGHA_OUTPUT_DELIMITER\n`;
        writeFileSync(output, data);
        echo(chalk.red("Error available in step output.error"));
      }

      await $`exit 1`;
    }

    const projectDrift = (await $`git status --porcelain -- ledgerlivemobile.xcodeproj`).stdout;
    if (projectDrift) {
      echo(
        chalk.red(
          `pod install changed the Xcode project. Run \`pnpm mobile pod\` and commit it:\n${projectDrift}`,
        ),
      );
      if (process.env.CI) {
        await $`git --no-pager diff -- ledgerlivemobile.xcodeproj`;
        await $`exit 1`;
      }
    }
  }
};

function getProcessOutput(error) {
  return `${error?.stdout ?? ""}\n${error?.stderr ?? ""}`;
}

function isStaleLocalPodspecsError(output) {
  return /Pods\/Local Podspecs/i.test(output);
}

function stripAnsi(text) {
  return text.replace(/\x1b\[[0-9;]*m/g, "");
}

function extractCocoaPodsError(output) {
  const cleanLines = stripAnsi(output).split("\n");
  const lastErrorIndex = cleanLines.findLastIndex(line => line.trimStart().startsWith("[!]"));
  if (lastErrorIndex === -1) return "";
  return cleanLines
    .slice(lastErrorIndex, lastErrorIndex + 20)
    .join("\n")
    .trim();
}

function renderClippySpeechBubble(lines) {
  const width = Math.max(...lines.map(line => line.length));
  const top = ` ${"_".repeat(width + 2)}`;
  const bottom = ` ${"-".repeat(width + 2)}`;
  const body = lines.map((line, index) => {
    const padded = line.padEnd(width, " ");
    if (lines.length === 1) return `< ${padded} >`;
    if (index === 0) return `/ ${padded} \\`;
    if (index === lines.length - 1) return `\\ ${padded} /`;
    return `| ${padded} |`;
  });

  const clippy = [
    "  \\",
    "   \\",
    "     __",
    "    /  \\",
    "    |  |",
    "    @  @",
    "    |  |",
    "    || |/",
    "    || ||",
    "    |\\_/|",
    "    \\___/",
  ];

  return [top, ...body, bottom, ...clippy].join("\n");
}

function formatPodInstallFailure(error) {
  const stdout = error?.stdout ?? "";
  const stderr = error?.stderr ?? "";
  const output = stripAnsi(getProcessOutput(error));
  const cocoaPodsError = extractCocoaPodsError(stdout) || extractCocoaPodsError(stderr);
  const isDeploymentTargetError = /required a higher minimum deployment target/i.test(output);
  const isLockfileMismatch =
    !isDeploymentTargetError &&
    /Podfile\.lock|deployment mode|could not find compatible versions|You have requested a deployment install|changed the version of the dependency/i.test(
      output,
    );
  const isBundlerError =
    /Bundler::|Could not find gem|Your Ruby version|bundle: command not found/i.test(output);
  const isNetworkError =
    /CDN: [^\n]*Repo update failed|\[!\]\s*CDN: [^\n]*couldn't be downloaded|Unable to add a source|Failed to connect|timed out|Could not resolve host/i.test(
      output,
    );

  const bubbleLines = [];

  if (isBundlerError) {
    bubbleLines.push(
      "CocoaPods failed due to a Ruby / Bundler issue.",
      "Run `cd apps/ledger-live-mobile && bundle install` and check",
      "that your Ruby version matches `mise.toml`.",
    );
  } else if (isNetworkError) {
    bubbleLines.push(
      "CocoaPods failed due to a network or spec repo error.",
      "Check your network/VPN connection and retry, or reset the",
      "CocoaPods repo cache (`rm -rf ~/.cocoapods/repos`).",
    );
  } else if (isLockfileMismatch) {
    bubbleLines.push(
      "CocoaPods lockfile (ios/Podfile.lock) is out of sync with",
      "native dependencies. Run `pnpm mobile pod` and commit the",
      "updated `Podfile.lock`.",
    );
  } else {
    bubbleLines.push(
      "CocoaPods `pod install --deployment` failed (see below).",
      "- Native deps changed: `pnpm mobile pod` and commit Podfile.lock",
      "- Corrupted Pods dir: `rm -rf apps/ledger-live-mobile/ios/Pods`",
    );
  }

  bubbleLines.push("", "Tip: skip iOS pods with `SKIP_BUNDLE_CHECK=1 pnpm i`.");

  const sections = [renderClippySpeechBubble(bubbleLines)];
  if (cocoaPodsError) {
    sections.push(`CocoaPods error:\n${cocoaPodsError}`);
  }

  return `\n${sections.join("\n\n")}\n`;
}

async function installPodsWithRecovery() {
  const runPodInstall = () => $`bundle exec pod install --deployment --repo-update --verbose`;

  try {
    await runPodInstall();
  } catch (error) {
    if (!isStaleLocalPodspecsError(getProcessOutput(error))) {
      throw error;
    }

    const localPodspecsPath = join(__dirname, "..", "ios", "Pods", "Local Podspecs");
    echo(
      chalk.yellow(
        "Stale CocoaPods cache detected in ios/Pods/Local Podspecs. Clearing it and retrying pod install...",
      ),
    );
    rmSync(localPodspecsPath, { recursive: true, force: true });
    await runPodInstall();
  }
}

await syncFamilies();
await final();
