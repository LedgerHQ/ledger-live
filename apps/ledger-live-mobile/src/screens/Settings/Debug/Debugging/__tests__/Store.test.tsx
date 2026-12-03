import React from "react";
import Share from "react-native-share";
import { fireEvent, render, screen, waitFor } from "@tests/test-renderer";
import { mockAgentIntentIdentityRecord } from "@domain/entity-agent-intent-identity/schema.mock";
import { mockAgentIntentIdentityState } from "@domain/entity-agent-intent-identity/slice.mock";
import Store from "../Store";

const record = mockAgentIntentIdentityRecord();

describe("Store", () => {
  it("should export the application state without the Agent Intent identity", async () => {
    render(<Store />, {
      overrideInitialState: state => ({
        ...state,
        agentIntentIdentity: mockAgentIntentIdentityState({ records: { production: record } }),
      }),
    });
    fireEvent.press(screen.getByTestId("enabled-debug-store-export"));

    await waitFor(() => expect(Share.open).toHaveBeenCalledTimes(1));
    const [{ url = "" }] = jest.mocked(Share.open).mock.calls[0];
    const exported = Buffer.from(url.replace("data:text/plain;base64,", ""), "base64").toString();
    expect(JSON.parse(exported)).toHaveProperty("settings");
    expect(exported).not.toContain(record.memberCredentials.privatekey);
  });
});
