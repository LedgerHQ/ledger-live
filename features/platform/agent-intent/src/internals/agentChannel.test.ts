import { enrollmentRequest, recoveryRequest } from "../__tests__/agentLinkKit";
import { agentCompletionPayload } from "./agentChannel";
import type { App16AccountAccess } from "../agents/app16AgentAccess";

const accountAccess: App16AccountAccess = {
  mode: "direct-app16-key-reader",
  environment: "production",
  trustchainId: "root-1",
  applicationPath: "m/0'/16'/0'",
};

describe("agentCompletionPayload", () => {
  it("should send an enrollment completion without account access as version 1", () => {
    const request = enrollmentRequest();

    expect(JSON.parse(agentCompletionPayload(request, "root-1"))).toEqual({
      version: 1,
      agentPubkey: request.publicKey,
      trustchainId: "root-1",
    });
  });

  it("should send an enrollment completion with account access as version 2", () => {
    const request = enrollmentRequest();

    expect(JSON.parse(agentCompletionPayload(request, "root-1", accountAccess))).toEqual({
      version: 2,
      agentPubkey: request.publicKey,
      trustchainId: "root-1",
      accountAccess,
    });
  });

  it("should send a recovery completion bound to the signed request", () => {
    const request = recoveryRequest();

    expect(JSON.parse(agentCompletionPayload(request, "root-1", accountAccess))).toMatchObject({
      version: 3,
      recovery: true,
      agentPubkey: request.publicKey,
      previousTrustchainId: "root-1",
      requestSignature: request.signature,
      trustchainId: "root-1",
    });
  });
});
