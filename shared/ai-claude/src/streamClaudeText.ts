import { clientOptions } from "./internals/clientOptions";
import { loadSdk, type Sdk } from "./internals/loadSdk";
import { requestParams } from "./internals/requestParams";
import { toClaudeClientError } from "./internals/toClaudeClientError";
import { toResult } from "./internals/toResult";
import { validateRequest } from "./internals/validateRequest";
import type { ClaudeTextRequest, ClaudeTextResult } from "./types";

export async function streamClaudeText(request: ClaudeTextRequest): Promise<ClaudeTextResult> {
  validateRequest(request);
  let sdk: Sdk | undefined;
  try {
    sdk = await loadSdk();
    const client = new sdk.default(clientOptions(request.apiKey));
    const stream = client.beta.messages.stream(requestParams(request), { signal: request.signal });
    stream.on("text", delta => request.onText(delta));
    stream.on("streamEvent", event => {
      if (event.type === "content_block_start" && event.content_block.type === "fallback") {
        request.onFallback?.({
          fromModel: event.content_block.from.model,
          toModel: event.content_block.to.model,
        });
      }
    });
    const message = await stream.finalMessage();
    return toResult(message, stream.request_id ?? null);
  } catch (error) {
    throw toClaudeClientError(error, sdk);
  }
}
