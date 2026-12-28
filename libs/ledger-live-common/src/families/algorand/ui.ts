import type { AlgorandOperation } from "./types";

export function formatMemo({
  blockHeight,
  extra: { memo },
}: Pick<AlgorandOperation, "blockHeight" | "extra">): string | undefined {
  const isPending = typeof blockHeight !== "number";
  if (!memo || isPending) return memo;

  const text = Buffer.from(memo, "base64").toString("utf8");

  return Buffer.from(text, "utf8").toString("base64") === memo ? text : memo;
}
