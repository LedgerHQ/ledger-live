import { describe, it, expect, beforeAll, afterAll } from "bun:test";
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

// The export is what agents install, so these tests read the exported tree, not the sources.

const root = path.resolve(import.meta.dir, "..");
const { version } = JSON.parse(readFileSync(path.join(root, "package.json"), "utf8"));

const TOP_LEVEL_VERSIONED = [
  "package.json",
  "plugin.json",
  "openclaw.plugin.json",
  ".claude-plugin/plugin.json",
  "plugins/ledger/.claude-plugin/plugin.json",
  ".cursor-plugin/plugin.json",
];
const MARKETPLACES = [".claude-plugin/marketplace.json", ".agents/plugins/marketplace.json"];
const CLAUDE_PLUGIN_DIR = "plugins/ledger";
const DIRECTORY_MAX_TEXT_BYTES = 500 * 1024;

function filesUnder(dir: string): string[] {
  return readdirSync(dir, { recursive: true, encoding: "utf8" }).filter(rel =>
    statSync(path.join(dir, rel)).isFile(),
  );
}

function isDirectoryFileType(rel: string): boolean {
  return /\.(md|json|png)$/.test(rel) || rel === "LICENSE";
}

let target = "";

function readJson(rel: string): Record<string, unknown> {
  return JSON.parse(readFileSync(path.join(target, rel), "utf8"));
}

function exportTo(dir: string, ...args: string[]): void {
  execFileSync(
    process.execPath,
    [path.join(root, "scripts/export-agent-plugin.mjs"), dir, ...args],
    { stdio: "pipe" },
  );
}

function exportedSkillMd(dir: string): string {
  return readFileSync(path.join(dir, "skills", "wallet-cli-usage", "SKILL.md"), "utf8");
}

beforeAll(async () => {
  target = await mkdtemp(path.join(tmpdir(), "export-agent-plugin-"));
  exportTo(target);
});

afterAll(async () => {
  await rm(target, { recursive: true, force: true });
});

describe("export-agent-plugin", () => {
  it.each(TOP_LEVEL_VERSIONED)("stamps the wallet-cli version into %s", rel => {
    expect(readJson(rel).version).toBe(version);
  });

  it("stamps the wallet-cli version into each Claude Code marketplace entry", () => {
    const { plugins } = readJson(".claude-plugin/marketplace.json") as {
      plugins: { version?: string }[];
    };
    expect(plugins.length).toBeGreaterThan(0);
    for (const plugin of plugins) expect(plugin.version).toBe(version);
  });

  it("names the plugin and its marketplace ledger", () => {
    for (const rel of [
      "package.json",
      "plugin.json",
      ".claude-plugin/plugin.json",
      "plugins/ledger/.claude-plugin/plugin.json",
      ".cursor-plugin/plugin.json",
    ]) {
      expect(readJson(rel).name, rel).toBe("ledger");
    }
    expect(readJson("openclaw.plugin.json").id).toBe("ledger");
    for (const rel of MARKETPLACES) {
      const { name, plugins } = readJson(rel) as { name: string; plugins: { name: string }[] };
      expect(name, rel).toBe("ledger");
      expect(
        plugins.map(plugin => plugin.name),
        rel,
      ).toEqual(["ledger"]);
    }
  });

  it("ships the skill in its standalone form under skills/", () => {
    const skillDir = path.join(target, "skills", "wallet-cli-usage");
    const skillMd = readFileSync(path.join(skillDir, "SKILL.md"), "utf8");
    expect(skillMd).toContain("name: wallet-cli-usage");
    expect(skillMd).not.toContain("pnpm --silent wallet-cli start");
    expect(existsSync(path.join(skillDir, "references", "agent-intent.md"))).toBe(true);
  });

  it("stamps the wallet-cli version into the skill and pins its install", () => {
    const skillMd = exportedSkillMd(target);
    expect(skillMd).toContain(`This copy documents wallet-cli ${version}.`);
    expect(skillMd).toContain(`\`npm i -g @ledgerhq/wallet-cli@${version}\``);
  });

  it("reads references from disk, never through the binary", () => {
    expect(exportedSkillMd(target)).not.toContain("skill retrieve");
  });

  it("lists only wallet-cli-usage as the OpenClaw skill root", () => {
    expect(readJson("openclaw.plugin.json").skills).toEqual(["./skills/wallet-cli-usage"]);
  });

  it("points OpenClaw's git install at the shipped runtime entry", () => {
    const { openclaw } = readJson("package.json") as { openclaw: { extensions: string[] } };
    for (const entry of openclaw.extensions)
      expect(existsSync(path.join(target, entry))).toBe(true);
  });

  it("copies the icon byte for byte", () => {
    const rel = "assets/icon.png";
    expect(readFileSync(path.join(target, rel))).toEqual(
      readFileSync(path.join(root, "agent-plugin", rel)),
    );
  });

  it("points the OpenAI listing icons at shipped files", () => {
    const { extensions } = readJson("plugin.json") as {
      extensions: { "com.openai": { interface: { logo: string; composerIcon: string } } };
    };
    const { logo, composerIcon } = extensions["com.openai"].interface;
    for (const icon of [logo, composerIcon]) expect(existsSync(path.join(target, icon))).toBe(true);
  });

  it("points the Anthropic listing icon at a file inside the Claude Code plugin folder", () => {
    const { icon } = readJson(`${CLAUDE_PLUGIN_DIR}/.claude-plugin/plugin.json`) as {
      icon: string;
    };
    expect(readFileSync(path.join(target, CLAUDE_PLUGIN_DIR, icon))).toEqual(
      readFileSync(path.join(root, "agent-plugin", "assets/icon.png")),
    );
  });

  it("points the Claude Code marketplace at the plugin folder", () => {
    const { plugins } = readJson(".claude-plugin/marketplace.json") as {
      plugins: { source: string }[];
    };
    expect(plugins.map(plugin => plugin.source)).toEqual([`./${CLAUDE_PLUGIN_DIR}`]);
    expect(existsSync(path.join(target, CLAUDE_PLUGIN_DIR, ".claude-plugin/plugin.json"))).toBe(
      true,
    );
  });

  it("ships the same skill in the Claude Code plugin folder as under skills/", () => {
    const pluginSkills = path.join(target, CLAUDE_PLUGIN_DIR, "skills", "wallet-cli-usage");
    const rootSkills = path.join(target, "skills", "wallet-cli-usage");
    expect(filesUnder(pluginSkills).sort()).toEqual(filesUnder(rootSkills).sort());
    for (const rel of filesUnder(rootSkills)) {
      expect(readFileSync(path.join(pluginSkills, rel), "utf8"), rel).toBe(
        readFileSync(path.join(rootSkills, rel), "utf8"),
      );
    }
  });

  it("ships the license and a README in the Claude Code plugin folder", () => {
    expect(readFileSync(path.join(target, CLAUDE_PLUGIN_DIR, "LICENSE"), "utf8")).toBe(
      readFileSync(path.join(root, "LICENSE"), "utf8"),
    );
    expect(existsSync(path.join(target, CLAUDE_PLUGIN_DIR, "README.md"))).toBe(true);
  });

  it("keeps the Claude Code plugin folder to the plugin directory's file types and size", () => {
    const files = filesUnder(path.join(target, CLAUDE_PLUGIN_DIR));
    expect(files.filter(rel => !isDirectoryFileType(rel))).toEqual([]);
    const textBytes = files
      .filter(rel => !rel.endsWith(".png"))
      .reduce((sum, rel) => sum + statSync(path.join(target, CLAUDE_PLUGIN_DIR, rel)).size, 0);
    expect(textBytes).toBeLessThanOrEqual(DIRECTORY_MAX_TEXT_BYTES);
  });

  it("copies the changelog", () => {
    expect(existsSync(path.join(target, "CHANGELOG.md"))).toBe(true);
  });

  it("keeps the README and the smoke test out of the export", () => {
    expect(existsSync(path.join(target, "README.md"))).toBe(false);
    expect(existsSync(path.join(target, "tests"))).toBe(false);
  });

  it("lists the files it wrote", () => {
    const listed = readFileSync(path.join(target, ".ledger-plugin-files"), "utf8").split("\n");
    expect(listed).toContain(".claude-plugin/marketplace.json");
    expect(listed).not.toContain("README.md");
  });
});

describe("export-agent-plugin over a previous export", () => {
  let dir = "";

  beforeAll(async () => {
    dir = await mkdtemp(path.join(tmpdir(), "export-agent-plugin-rerun-"));
    await writeFile(path.join(dir, ".ledger-plugin-files"), "plugin.yaml\n");
    await writeFile(path.join(dir, "plugin.yaml"), "name: stale\n");
    await writeFile(path.join(dir, "LICENSE"), "kept\n");
    exportTo(dir);
  });

  afterAll(async () => {
    await rm(dir, { recursive: true, force: true });
  });

  it("deletes a file the previous export wrote and this one does not", () => {
    expect(existsSync(path.join(dir, "plugin.yaml"))).toBe(false);
  });

  it("keeps files it never wrote", () => {
    expect(readFileSync(path.join(dir, "LICENSE"), "utf8")).toBe("kept\n");
  });

  it("refuses a listed path outside the target", async () => {
    const escape = await mkdtemp(path.join(tmpdir(), "export-agent-plugin-escape-"));
    try {
      await writeFile(path.join(escape, ".ledger-plugin-files"), "../outside\n");
      expect(() => exportTo(escape)).toThrow();
    } finally {
      await rm(escape, { recursive: true, force: true });
    }
  });
});

describe("export-agent-plugin with a version", () => {
  let dir = "";

  beforeAll(async () => {
    dir = await mkdtemp(path.join(tmpdir(), "export-agent-plugin-version-"));
    exportTo(dir, "9.8.7-nightly.1");
  });

  afterAll(async () => {
    await rm(dir, { recursive: true, force: true });
  });

  it("stamps that version instead of package.json's", () => {
    expect(JSON.parse(readFileSync(path.join(dir, "plugin.json"), "utf8")).version).toBe(
      "9.8.7-nightly.1",
    );
    expect(exportedSkillMd(dir)).toContain("This copy documents wallet-cli 9.8.7-nightly.1.");
    expect(exportedSkillMd(dir)).toContain("`npm i -g @ledgerhq/wallet-cli@9.8.7-nightly.1`");
  });

  it("refuses a value that is not a version before writing anything", async () => {
    const empty = await mkdtemp(path.join(tmpdir(), "export-agent-plugin-bad-version-"));
    try {
      expect(() => exportTo(empty, "latest")).toThrow();
      expect(existsSync(path.join(empty, "plugin.json"))).toBe(false);
    } finally {
      await rm(empty, { recursive: true, force: true });
    }
  });
});

describe("agent-plugin sources", () => {
  it.each([...TOP_LEVEL_VERSIONED, ".claude-plugin/marketplace.json"])(
    "%s carries no version of its own",
    rel => {
      const source = readFileSync(path.join(root, "agent-plugin", rel), "utf8");
      expect(source).not.toContain('"version"');
    },
  );
});
