const { styleText } = require("node:util");
const hasha = require("hasha");
const fs = require("fs");
const child_process = require("child_process");
const path = require("path");

let execa;

const rebuildDeps = async (folder, file) => {
  await execa("npm", ["run", "install-deps"], {
    stdio: "inherit",
    // env: { DEBUG: "electron-builder" },
  });
  const checksum = await hasha.fromFile(path.join("..", "..", "pnpm-lock.yaml"), {
    algorithm: "md5",
  });
  console.log(styleText("blue", "creating a new file with checksum"));
  if (fs.existsSync(folder)) {
    await fs.promises.writeFile(`${folder}${file}`, checksum);
  } else {
    await fs.promises.mkdir(folder, { recursive: true });
    await fs.promises.writeFile(`${folder}${file}`, checksum);
  }
  console.log(styleText("blue", "file created"));
};

async function main() {
  const folder = ".cache/desktop-native-deps/";
  const file = "LEDGER_HASH_pnpm-lock.yaml.hash";
  const fullPath = `${folder}${file}`;

  await import("execa").then(mod => {
    execa = mod.execa;
  });

  try {
    const oldChecksum = await fs.promises.readFile(fullPath, { encoding: "utf8" });
    const currentChecksum = await hasha.fromFile(path.join("..", "..", "pnpm-lock.yaml"), {
      algorithm: "md5",
    });
    if (oldChecksum !== currentChecksum) {
      rebuildDeps(folder, file);
    } else {
      console.log(styleText("blue", "checksum are identical, no need to rebuild deps"));
    }
  } catch (error) {
    console.log(
      styleText(
        "blue",
        "no previous checksum saved, will rebuild native deps and save new checksum",
      ),
    );
    try {
      await rebuildDeps(folder, file);
    } catch (error) {
      console.log(styleText("red", "rebuilding error"));
    }
  }

  const releaseNotes = fs.existsSync("release-notes.json");
  if (!releaseNotes) {
    fs.writeFileSync("release-notes.json", JSON.stringify([], null, 2), "utf-8");
  }
}

main();
