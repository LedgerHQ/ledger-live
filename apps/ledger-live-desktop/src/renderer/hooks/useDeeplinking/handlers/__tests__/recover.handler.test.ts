import { recoverHandler, recoverRestoreFlowHandler } from "../recover.handler";
import { createMockContext } from "./test-utils";

describe("recover.handler", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe("recoverHandler", () => {
    it("navigates to recover page with path", () => {
      const context = createMockContext();

      recoverHandler(
        {
          type: "recover",
          path: "protect-setup",
          search: "",
        },
        context,
      );

      expect(context.navigate).toHaveBeenCalledWith("/recover/protect-setup", undefined, "");
    });

    it("passes search params through", () => {
      const context = createMockContext();

      recoverHandler(
        {
          type: "recover",
          path: "platform",
          search: "?step=2",
        },
        context,
      );

      expect(context.navigate).toHaveBeenCalledWith("/recover/platform", undefined, "?step=2");
    });

    it.each([
      { path: "another-app", state: { deviceId: "device-1", restoreDeviceModelId: "stax" } },
      { path: "platform", state: { deviceId: "device-1", fromOnboarding: true } },
    ])(
      "should not carry device state outside the same Restore app for $path",
      ({ path, state }) => {
        const context = createMockContext({
          currentPathname: "/recover/platform",
          currentSearch: "?step=1",
          currentLocationState: state,
        });

        recoverHandler({ type: "recover", path, search: "?step=2" }, context);

        expect(context.navigate).toHaveBeenCalledWith(`/recover/${path}`, undefined, "?step=2");
      },
    );

    it("merges location state and bumps recoverDeeplinkAt when already on the same recover URL", () => {
      const context = createMockContext({
        currentPathname: "/recover/platform",
        currentSearch: "?step=2",
        currentLocationState: { deviceId: "device-1", fromOnboarding: true },
      });

      recoverHandler(
        {
          type: "recover",
          path: "platform",
          search: "?step=2",
        },
        context,
      );

      expect(context.navigate).toHaveBeenCalledWith(
        "/recover/platform",
        expect.objectContaining({
          deviceId: "device-1",
          fromOnboarding: true,
          recoverDeeplinkAt: expect.any(String),
        }),
        "?step=2",
      );
    });

    it("handles empty path by navigating to /recover/ when no recoverAppId in context", () => {
      const context = createMockContext();

      recoverHandler(
        {
          type: "recover",
          path: "",
          search: "",
        },
        context,
      );

      expect(context.navigate).toHaveBeenCalledWith("/recover/", undefined, "");
    });

    it("uses recoverAppId from context when path is empty (e.g. ledgerwallet://recover)", () => {
      const context = createMockContext({ recoverAppId: "protect-id" });

      recoverHandler(
        {
          type: "recover",
          path: "",
          search: "",
        },
        context,
      );

      expect(context.navigate).toHaveBeenCalledWith("/recover/protect-id", undefined, "");
    });
  });

  describe("recoverRestoreFlowHandler", () => {
    it("should keep the pending device read when the return link is delivered twice", () => {
      const context = createMockContext({
        currentPathname: "/recover-restore",
        currentLocationState: { deviceId: "device-1" },
      });

      recoverRestoreFlowHandler({ type: "recover-restore-flow" }, context);

      expect(context.navigate).not.toHaveBeenCalled();
    });

    it("navigates to recover-restore page", () => {
      const context = createMockContext();

      recoverRestoreFlowHandler({ type: "recover-restore-flow" }, context);

      expect(context.navigate).toHaveBeenCalledWith("/recover-restore");
    });
  });
});
