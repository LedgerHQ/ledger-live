export type GuardedAnswer = Readonly<{
  text: string;
  linksRemoved: number;
  mentionsSecrets: boolean;
}>;

const LINK_REMOVED = "(link removed)";
const MARKDOWN_LINK = /!?\[([^\]\n]*)\]\(([^)\n]*)\)/g;
const URL_TAIL = String.raw`(?:\[[^\]\n]*\]|[^\s<>"')\]])*`;
const SCHEME_URL = new RegExp(String.raw`\b[a-z][a-z0-9+.-]{1,15}:\/\/` + URL_TAIL, "gi");
const WWW_HOST = new RegExp(String.raw`\bwww\.` + URL_TAIL, "gi");
const DOMAIN_LIKE = new RegExp(
  String.raw`\b(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+([a-z]{2,24})\b(?::\d{1,5})?(\/` +
    URL_TAIL +
    ")?",
  "gi",
);
const SECRET_MENTIONS =
  /\b(?:recovery|seed|secret)\s+phrases?\b|\bmnemonics?\b|\bprivate\s+keys?\b|\b(?:12|18|24)\s+words\b/i;

const LINK_TLDS: ReadonlySet<string> = new Set([
  "ai",
  "app",
  "biz",
  "cc",
  "ch",
  "cloud",
  "cn",
  "co",
  "com",
  "crypto",
  "de",
  "dev",
  "eth",
  "eu",
  "exchange",
  "finance",
  "fr",
  "gg",
  "info",
  "io",
  "jp",
  "link",
  "ly",
  "me",
  "money",
  "near",
  "net",
  "network",
  "nft",
  "online",
  "org",
  "page",
  "ru",
  "site",
  "so",
  "sol",
  "tech",
  "to",
  "ton",
  "top",
  "tv",
  "uk",
  "us",
  "wallet",
  "xyz",
  "zone",
]);

export function guardAnswer(answer: string): GuardedAnswer {
  let linksRemoved = 0;
  const removeLink = (): string => {
    linksRemoved += 1;
    return LINK_REMOVED;
  };
  const text = answer
    .replace(MARKDOWN_LINK, (_, label: string) => `${label} ${removeLink()}`)
    .replace(SCHEME_URL, removeLink)
    .replace(WWW_HOST, removeLink)
    .replace(DOMAIN_LIKE, (match, tld: string, path: string | undefined) =>
      path !== undefined || LINK_TLDS.has(tld.toLowerCase()) ? removeLink() : match,
    );
  return { text, linksRemoved, mentionsSecrets: SECRET_MENTIONS.test(answer) };
}
