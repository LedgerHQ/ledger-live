import {
  AGENT_INTENT_HISTORY_STATUSES,
  AGENT_INTENT_PENDING_STATUSES,
  isPendingAgentIntentStatus,
} from "./constants";
import { AgentIntentRecordStatusSchema, AgentIntentStatusSchema } from "./schema";

describe("agent intent status groups", () => {
  it("should list created and crafted as pending", () => {
    expect(AGENT_INTENT_PENDING_STATUSES).toEqual(["created", "crafted"]);
  });

  it("should put every other status in history", () => {
    expect([...AGENT_INTENT_PENDING_STATUSES, ...AGENT_INTENT_HISTORY_STATUSES].sort()).toEqual(
      [...AgentIntentStatusSchema.options].sort(),
    );
  });
});

describe("isPendingAgentIntentStatus", () => {
  it("should take a parsed record's status and refuse an unknown one", () => {
    const statuses = ["created", "crafted", "signed", "newer-status"].map(status =>
      AgentIntentRecordStatusSchema.parse(status),
    );

    expect(statuses.map(isPendingAgentIntentStatus)).toEqual([true, true, false, false]);
  });
});
