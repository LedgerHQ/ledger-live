import { track } from "@shared/analytics";
import {
  READ_ONLY_MODE_EXITED_EVENT,
  trackReadOnlyModeExited,
  type ReadOnlyModeExitSource,
} from "./readOnlyModeTracking";

jest.mock("@shared/analytics", () => ({
  track: jest.fn(),
}));

describe("trackReadOnlyModeExited", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  const sources: ReadOnlyModeExitSource[] = [
    "device_connection",
    "seeded_onboarding",
    "sync_onboarding",
    "wallet_sync",
    "recover_bypass",
  ];

  it.each(sources)("should track readonly_mode_exited with source %s", source => {
    trackReadOnlyModeExited(source);

    expect(track).toHaveBeenCalledTimes(1);
    expect(track).toHaveBeenCalledWith(READ_ONLY_MODE_EXITED_EVENT, { source });
  });
});
