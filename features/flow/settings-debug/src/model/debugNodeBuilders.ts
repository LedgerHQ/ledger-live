import {
  DEBUG_PLATFORMS,
  type DebugPlatform,
  type DebugTag,
  type DebugToolOrder,
} from "./debugVocabulary";

const MOBILE_ONLY = ["mobile"] as const;
const DESKTOP_ONLY = ["desktop"] as const;

function entry<
  const Id extends string,
  const Icon extends string,
  const Platforms extends readonly DebugPlatform[],
  const Tags extends readonly DebugTag[],
>(id: Id, icon: Icon, platforms: Platforms, tags: Tags, leading: boolean) {
  return {
    kind: "entry",
    id,
    icon,
    platforms,
    tags,
    leading,
    destination: { kind: "screen" },
  } as const;
}

function toolsOn<const Platforms extends readonly DebugPlatform[]>(
  platforms: Platforms,
  { leading } = { leading: false },
) {
  return <
    const Id extends string,
    const Icon extends string,
    const Tags extends readonly DebugTag[] = readonly [],
  >(
    id: Id,
    icon: Icon,
    tags?: Tags,
  ) => entry(id, icon, platforms, (tags ?? []) as Tags, leading);
}

export const mobileTool = toolsOn(MOBILE_ONLY);
export const desktopTool = toolsOn(DESKTOP_ONLY);
export const sharedTool = toolsOn(DEBUG_PLATFORMS);
export const leadingSharedTool = toolsOn(DEBUG_PLATFORMS, { leading: true });

type ToolDraft = ReturnType<typeof entry>;

type InSection<Parent extends string, Tools extends readonly ToolDraft[]> = {
  [Index in keyof Tools]: Tools[Index] & Readonly<{ parent: Parent }>;
};

function attachTo<const Parent extends string, const Tools extends readonly ToolDraft[]>(
  parent: Parent,
  tools: Tools,
) {
  return tools.map(tool => ({ ...tool, parent })) as unknown as InSection<Parent, Tools>;
}

export function menuSection<
  const Id extends string,
  const Icon extends string,
  const Tools extends readonly ToolDraft[],
>(id: Id, icon: Icon, tools: Tools, toolOrder: DebugToolOrder = "catalog") {
  const node = {
    kind: "section",
    id,
    parent: null,
    icon,
    toolOrder,
    destination: { kind: "menu" },
  } as const;
  return [node, ...attachTo(id, tools)] as const;
}

export function alphabeticalMenuSection<
  const Id extends string,
  const Icon extends string,
  const Tools extends readonly ToolDraft[],
>(id: Id, icon: Icon, tools: Tools) {
  return menuSection(id, icon, tools, "alphabetical");
}

export function redirectSection<
  const Id extends string,
  const Icon extends string,
  const Target extends string,
  const Tools extends readonly ToolDraft[],
>(id: Id, icon: Icon, target: Target, tools: Tools) {
  const node = {
    kind: "section",
    id,
    parent: null,
    icon,
    toolOrder: "catalog",
    destination: { kind: "redirect", to: target },
  } as const;
  return [node, ...attachTo(id, tools)] as const;
}
