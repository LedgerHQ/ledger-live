import { RECEIVE_FLOW, toTrackingFlow } from "./receiveTracking";

describe("toTrackingFlow", () => {
  it("names the modular drawer receive flow `receive`", () => {
    expect(toTrackingFlow("receive_flow")).toBe(RECEIVE_FLOW);
  });

  it.each(["add_account", "send_flow", "live_app", "receive"])("keeps %s as it is", flow => {
    expect(toTrackingFlow(flow)).toBe(flow);
  });
});
