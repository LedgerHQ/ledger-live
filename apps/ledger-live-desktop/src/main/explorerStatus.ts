import { net } from "electron";

export const ADI_EXPLORER_HOST = "explorer-bls.adifoundation.ai";

const REQUEST_TIMEOUT_MS = 5000;

function assertAllowedUrl(url: unknown): string {
  if (typeof url !== "string") throw new Error("explorer status: url must be a string");
  const parsed = new URL(url);
  const allowed =
    parsed.protocol === "https:" &&
    parsed.host === ADI_EXPLORER_HOST &&
    parsed.username === "" &&
    parsed.password === "";
  if (!allowed) throw new Error("explorer status: url is not allowed");
  return parsed.href;
}

// The explorer's 403 has no CORS header, so the renderer would only see a network error.
export async function fetchExplorerStatus(url: unknown): Promise<number> {
  const response = await net.fetch(assertAllowedUrl(url), {
    method: "GET",
    redirect: "manual",
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    bypassCustomProtocolHandlers: true,
  });
  return response.status;
}
