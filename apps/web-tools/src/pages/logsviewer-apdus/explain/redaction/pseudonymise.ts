import { PseudonymCollisionError } from "../../errors";
import { toHex } from "./hex";
import { crockfordTag, formatLevelPlaceholder, formatValuePlaceholder } from "./placeholders";
import type {
  Canonical,
  HmacSign,
  PNode,
  PathSegment,
  PlaceholderClass,
  Projection,
  Pseudonymised,
  RedactedJson,
} from "./types";

const BYTES_DOMAIN = 0x01;
const TEXT_DOMAIN = 0x02;
const LEVEL_DOMAIN_BASE = 0x10;
const LEVEL_VALUE_BYTES = 4;

type Tagger = Readonly<{
  tag: (domain: number, bytes: Uint8Array) => Promise<string>;
  rehydration: Map<string, string>;
}>;

function createTagger(sign: HmacSign): Tagger {
  const memo = new Map<string, string>();
  const owners = new Map<string, string>();
  const tag = async (domain: number, bytes: Uint8Array): Promise<string> => {
    const message = new Uint8Array(bytes.length + 1);
    message[0] = domain;
    message.set(bytes, 1);
    const identity = toHex(message);
    const known = memo.get(identity);
    if (known) return known;
    const created = crockfordTag(await sign(message));
    if (owners.has(created)) throw new PseudonymCollisionError();
    owners.set(created, identity);
    memo.set(identity, created);
    return created;
  };
  return { tag, rehydration: new Map() };
}

async function secretPlaceholder(
  cls: PlaceholderClass,
  value: Canonical,
  tagger: Tagger,
): Promise<string> {
  const isBytes = value.domain === "bytes";
  const tag = await tagger.tag(isBytes ? BYTES_DOMAIN : TEXT_DOMAIN, value.bytes);
  const size = isBytes ? value.bytes.length : value.display.length;
  const placeholder = formatValuePlaceholder(cls, tag, value.domain, size);
  tagger.rehydration.set(placeholder, value.display);
  return placeholder;
}

function levelBytes(value: number): Uint8Array {
  const bytes = new Uint8Array(LEVEL_VALUE_BYTES);
  new DataView(bytes.buffer).setUint32(0, value);
  return bytes;
}

async function segmentText(segment: PathSegment, tagger: Tagger): Promise<string> {
  if (segment.kind === "literal") return segment.text;
  const tag = await tagger.tag(LEVEL_DOMAIN_BASE + segment.level, levelBytes(segment.value));
  const placeholder = formatLevelPlaceholder(segment.cls, tag);
  tagger.rehydration.set(placeholder, String(segment.value));
  return `${placeholder}${segment.hardened ? "'" : ""}`;
}

async function toJson(node: PNode, tagger: Tagger): Promise<RedactedJson> {
  switch (node.t) {
    case "lit":
      return node.v;
    case "secret":
      return secretPlaceholder(node.cls, node.value, tagger);
    case "path": {
      const parts: string[] = [];
      for (const segment of node.segments) parts.push(await segmentText(segment, tagger));
      return `m/${parts.join("/")}`;
    }
    case "arr": {
      const items: RedactedJson[] = [];
      for (const item of node.items) items.push(await toJson(item, tagger));
      return items;
    }
    case "obj": {
      const record: Record<string, RedactedJson> = {};
      for (const [key, child] of node.entries) record[key] = await toJson(child, tagger);
      return record;
    }
  }
}

export async function pseudonymise(projection: Projection, sign: HmacSign): Promise<Pseudonymised> {
  const tagger = createTagger(sign);
  const payload = await toJson(projection.root, tagger);
  return { payload, rehydration: tagger.rehydration };
}
