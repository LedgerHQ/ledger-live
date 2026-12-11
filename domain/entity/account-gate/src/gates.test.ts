import { receiveGate, sendGate } from "./gates";
import { mockAccountGate, mockAssetGate } from "./schema.mock";

const onboarding = { type: "onboarding" } as const;
const toActivate = mockAssetGate({ gate: { type: "activation" } });

describe("receiveGate", () => {
  it("should let a ready account receive its native coin", () => {
    expect(receiveGate(mockAccountGate(), mockAssetGate())).toBeNull();
  });

  it("should let a ready account receive when no asset is given", () => {
    expect(receiveGate(mockAccountGate())).toBeNull();
  });

  it("should stop an account before its onboarding, whatever the asset", () => {
    expect(receiveGate(mockAccountGate({ gate: onboarding }), toActivate)).toEqual(onboarding);
  });

  it("should stop an account before the activation of the asset", () => {
    expect(receiveGate(mockAccountGate(), toActivate)).toEqual(toActivate.gate);
  });
});

describe("sendGate", () => {
  it("should let a ready account send", () => {
    expect(sendGate(mockAccountGate())).toBeNull();
  });

  it("should stop an account before its onboarding", () => {
    expect(sendGate(mockAccountGate({ gate: onboarding }))).toEqual(onboarding);
  });
});
