import {
  findDebugNode,
  getVisibleSections,
  isAvailableOn,
  isSortedByTitle,
} from "../logic/debugCatalogQueries";
import { resolveDestination } from "../logic/resolveDestination";
import { DEBUG_ENTRIES, DEBUG_SECTIONS } from "./debugCatalog";
import { DEBUG_NODES } from "./debugNodes";
import { DEBUG_PLATFORMS } from "./debugVocabulary";

const platformsOf = (entry: (typeof DEBUG_ENTRIES)[number]): readonly string[] => entry.platforms;

describe("the debug catalog", () => {
  it("gives every node a unique id", () => {
    const ids = DEBUG_NODES.map(({ id }) => id);

    expect(new Set(ids).size).toBe(ids.length);
  });

  it("attaches every entry to an existing section", () => {
    const sectionIds = new Set<string>(DEBUG_SECTIONS.map(({ id }) => id));

    expect(DEBUG_ENTRIES.filter(({ parent }) => !sectionIds.has(parent))).toEqual([]);
  });

  it("gives every entry at least one known platform", () => {
    expect(DEBUG_ENTRIES.filter(entry => platformsOf(entry).length === 0)).toEqual([]);
    expect(
      DEBUG_ENTRIES.flatMap(platformsOf).filter(
        platform => !DEBUG_PLATFORMS.some(known => known === platform),
      ),
    ).toEqual([]);
  });

  it.each(DEBUG_PLATFORMS)("resolves every node that exists on %s to a destination", platform => {
    const unresolved = DEBUG_NODES.filter(node => {
      if (node.kind === "entry" && !isAvailableOn(node, platform)) return false;
      return resolveDestination(node.id, platform) === undefined;
    }).map(({ id }) => id);

    expect(unresolved).toEqual([]);
  });

  it("only redirects to a node that exists", () => {
    const dangling = DEBUG_NODES.flatMap(node =>
      node.destination.kind === "redirect" && !findDebugNode(node.destination.to) ? [node.id] : [],
    );

    expect(dangling).toEqual([]);
  });

  it("names every node in lowerCamelCase, the shape its i18n key and test ids rely on", () => {
    expect(DEBUG_NODES.filter(({ id }) => !/^[a-z][A-Za-z0-9]*$/.test(id))).toEqual([]);
  });

  it("only redirects a section to one of its own tools", () => {
    const strangers = DEBUG_SECTIONS.flatMap(({ id, destination }) => {
      if (destination.kind !== "redirect") return [];
      const target = findDebugNode(destination.to);
      return target?.kind === "entry" && target.parent === id ? [] : [id];
    });

    expect(strangers).toEqual([]);
  });

  it("keeps leading tools out of the sections sorted by title, which would bury them", () => {
    const buried = DEBUG_ENTRIES.filter(
      ({ leading, parent }) => leading && isSortedByTitle(parent),
    ).map(({ id }) => id);

    expect(buried).toEqual([]);
  });

  it.each(DEBUG_PLATFORMS)(
    "leaves no section without a row on %s once empty ones are hidden",
    platform => {
      const visible = new Set(getVisibleSections(platform).map(({ id }) => id));
      const withTools = DEBUG_SECTIONS.filter(({ id }) =>
        DEBUG_ENTRIES.some(entry => entry.parent === id && isAvailableOn(entry, platform)),
      ).map(({ id }) => id);

      expect(withTools.filter(id => !visible.has(id))).toEqual([]);
    },
  );
});
