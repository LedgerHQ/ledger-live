import { mockAccountReceive } from "@domain/entity-account-receive/schema.mock";
import { toReceiveAddressOperationStatus } from "./toReceiveAddressOperationStatus";
import type { ReceiveScreenState } from "./toReceiveScreenState";

const READY: ReceiveScreenState = { type: "ready", receive: mockAccountReceive() };
const READ_ERROR = Object.assign(new Error("sync failed"), { name: "NetworkDown" });

describe("toReceiveAddressOperationStatus", () => {
  it.each<[string, Parameters<typeof toReceiveAddressOperationStatus>[0], unknown]>([
    [
      "running while loading",
      { data: { type: "loading" }, isSanctioned: false, isAddressShown: false, isCovered: false },
      { type: "running" },
    ],
    [
      "running while the address is checked or picked",
      { data: READY, isSanctioned: false, isAddressShown: false, isCovered: false },
      { type: "running" },
    ],
    [
      "succeeded once the address shows",
      { data: READY, isSanctioned: false, isAddressShown: true, isCovered: false },
      { type: "succeeded" },
    ],
    [
      "succeeded as sanctioned when the address is listed",
      { data: READY, isSanctioned: true, isAddressShown: false, isCovered: false },
      { type: "succeeded", attributes: { outcome: "sanctioned" } },
    ],
    [
      "succeeded as onboarding required",
      {
        data: { type: "onboardingRequired" },
        isSanctioned: false,
        isAddressShown: false,
        isCovered: false,
      },
      { type: "succeeded", attributes: { outcome: "onboarding_required" } },
    ],
    [
      "succeeded as activation required",
      {
        data: { type: "activationRequired" },
        isSanctioned: false,
        isAddressShown: false,
        isCovered: false,
      },
      { type: "succeeded", attributes: { outcome: "activation_required" } },
    ],
    [
      "failed as an error with the read error",
      {
        data: { type: "error", error: READ_ERROR },
        isSanctioned: false,
        isAddressShown: false,
        isCovered: false,
      },
      {
        type: "failed",
        reason: "ERROR",
        attributes: expect.objectContaining({ error_name: "NetworkDown" }),
      },
    ],
    [
      "running while a panel covers the shown address",
      { data: READY, isSanctioned: false, isAddressShown: true, isCovered: true },
      { type: "running" },
    ],
    [
      "running while a panel covers a gate",
      {
        data: { type: "onboardingRequired" },
        isSanctioned: false,
        isAddressShown: false,
        isCovered: true,
      },
      { type: "running" },
    ],
    [
      "failed even when a panel covers the error",
      {
        data: { type: "error", error: READ_ERROR },
        isSanctioned: false,
        isAddressShown: false,
        isCovered: true,
      },
      {
        type: "failed",
        reason: "ERROR",
        attributes: expect.objectContaining({ error_name: "NetworkDown" }),
      },
    ],
  ])("should be %s", (_, screen, status) => {
    expect(toReceiveAddressOperationStatus(screen)).toEqual(status);
  });
});
