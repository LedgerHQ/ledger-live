import { selectKeyRingSession } from "@features/platform-key-ring";
import { fakeKeyRingClient } from "@features/platform-key-ring/testing";
import { mockKeyRingState } from "@domain/entity-key-ring/slice.mock";
import {
  buildAddMemberIntentInput,
  buildRemoveMemberIntentInput,
  ledgerSyncResultOrder,
} from "./intents";
import { member } from "./__tests__/fixtures";

const session = selectKeyRingSession({ trustchain: mockKeyRingState() });
const client = fakeKeyRingClient();

describe("buildAddMemberIntentInput", () => {
  it("should pass the one result order of the process", () => {
    const input = buildAddMemberIntentInput({ session, client, allowTreeCreation: true });
    expect(input).toEqual({
      session,
      client,
      resultOrder: ledgerSyncResultOrder,
      allowTreeCreation: true,
    });
    expect(input.resultOrder).toBe(ledgerSyncResultOrder);
  });

  it.each([true, false])("should pass the allowTreeCreation policy %p of the app", value => {
    expect(
      buildAddMemberIntentInput({ session, client, allowTreeCreation: value }).allowTreeCreation,
    ).toBe(value);
  });
});

describe("buildRemoveMemberIntentInput", () => {
  it("should pass the member and the one result order of the process", () => {
    const removed = member("member-2");
    expect(buildRemoveMemberIntentInput({ session, member: removed, client })).toEqual({
      session,
      member: removed,
      client,
      resultOrder: ledgerSyncResultOrder,
    });
  });
});
