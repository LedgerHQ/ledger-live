import type { AgentIntentFailure } from "@domain/api-agent-intent";

export class AgentIntentRequestError extends Error {
  override name = "AgentIntentRequestError";

  constructor(
    readonly failure: AgentIntentFailure,
    options?: ErrorOptions,
  ) {
    super(describeFailure(failure), options);
  }
}

export class AgentIntentCraftMismatchError extends Error {
  override name = "AgentIntentCraftMismatchError";
}

export class AgentIntentCraftExpiredError extends Error {
  override name = "AgentIntentCraftExpiredError";
}

export class AgentIntentSignatureFormatError extends Error {
  override name = "AgentIntentSignatureFormatError";
}

function describeFailure(failure: AgentIntentFailure): string {
  switch (failure.kind) {
    case "http":
      return [`Agent Intent request failed with ${failure.status}`, failure.type, failure.message]
        .filter(Boolean)
        .join(": ");
    case "invalid-request":
      return `Invalid Agent Intent request: ${failure.issues}`;
    case "unreadable-response":
      return "Unreadable Agent Intent response";
    case "network":
      return "Agent Intent service unreachable";
    case "unknown":
      return failure.message ?? "Agent Intent request failed";
  }
}
