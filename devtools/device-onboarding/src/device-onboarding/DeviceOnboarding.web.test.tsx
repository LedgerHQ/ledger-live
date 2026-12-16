import { render, screen } from "@support/jest/devtools/web";
import userEvent from "@testing-library/user-event";
import { buildProps } from "jest/deviceOnboardingProps";
import {
  emptyLogCopy,
  featureFlagCopy,
  featureFlagSourceCopy,
  headerCopy,
  logCopy,
  devicesCopy,
  overrideCopy,
} from "./configCopy";
import DeviceOnboarding from "./DeviceOnboarding";

const connectedDevice = {
  name: "Ledger Flex",
  modelId: "europa",
  sessionId: "session-1",
  wired: false,
};

describe("DeviceOnboarding", () => {
  it("asks you to pair a device before the log starts", () => {
    render(<DeviceOnboarding {...buildProps()} />);

    expect(screen.getByText(emptyLogCopy.title)).toBeInTheDocument();
    expect(screen.getByText(emptyLogCopy.description)).toBeInTheDocument();
    expect(screen.queryByText(logCopy.noEvent)).not.toBeInTheDocument();
  });

  it("renders the OS update dialogs the host mounts, on either tab", () => {
    render(
      <DeviceOnboarding
        {...buildProps({ updateDialogs: <div data-testid="os-update-dialogs" /> })}
      />,
    );

    expect(screen.getByTestId("os-update-dialogs")).toBeInTheDocument();
  });

  it("renders the state and one button per offered event", () => {
    render(
      <DeviceOnboarding
        {...buildProps({
          status: "running",
          device: connectedDevice,
          state: "checks.genuineCheck",
          sendableEvents: [{ event: { type: "CONTINUE" } }, { event: { type: "QUIT" } }],
          nextStates: [{ event: "DEVICE_STATE_READ", state: "routing" }],
        })}
      />,
    );

    expect(screen.getByText("Ledger Flex · europa · BLE · session-1")).toBeInTheDocument();
    expect(screen.getByText("DEVICE_STATE_READ")).toBeInTheDocument();
    expect(screen.getByText("routing")).toBeInTheDocument();
    expect(screen.getByText("checks.genuineCheck")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "CONTINUE" })).toBeEnabled();
    expect(screen.getByRole("button", { name: "QUIT" })).toBeEnabled();
  });

  it("sends the event whole, payload included, under the host's own label", async () => {
    const send = jest.fn();
    const refused = { type: "GENUINE_CHECK_REFUSED", failure: new Error("user said no") } as const;
    render(
      <DeviceOnboarding
        {...buildProps({
          status: "running",
          device: connectedDevice,
          state: "readingState",
          sendableEvents: [{ event: refused, label: "REFUSED · user" }],
          send,
        })}
      />,
    );

    await userEvent.click(screen.getByRole("button", { name: "REFUSED · user" }));

    expect(send).toHaveBeenCalledWith(refused);
  });

  it("refuses to send while no flow is running", () => {
    render(
      <DeviceOnboarding
        {...buildProps({
          status: "exited",
          state: "readingState",
          sendableEvents: [{ event: { type: "CONTINUE" } }],
        })}
      />,
    );

    expect(screen.getByRole("button", { name: "CONTINUE" })).toBeDisabled();
  });

  it("connects on demand and resets the run", async () => {
    const connect = jest.fn();
    const reset = jest.fn();
    render(<DeviceOnboarding {...buildProps({ status: "exited", connect, reset })} />);

    await userEvent.click(screen.getByRole("button", { name: headerCopy.connect }));
    await userEvent.click(screen.getByRole("button", { name: headerCopy.reset }));

    expect(connect).toHaveBeenCalledTimes(1);
    expect(reset).toHaveBeenCalledTimes(1);
  });

  it("forgets the app devices from the config tab", async () => {
    const user = userEvent.setup();
    const forgetDevices = jest.fn();
    render(<DeviceOnboarding {...buildProps({ forgetDevices })} />);

    await user.click(screen.getByRole("radio", { name: headerCopy.config }));
    await user.click(screen.getByRole("button", { name: devicesCopy.reset }));

    expect(forgetDevices).toHaveBeenCalledTimes(1);
  });

  it("hides Show Connect a device again when the host cannot clear the devices", async () => {
    const user = userEvent.setup();
    render(<DeviceOnboarding {...buildProps()} />);

    await user.click(screen.getByRole("radio", { name: headerCopy.config }));

    expect(screen.queryByRole("button", { name: devicesCopy.reset })).not.toBeInTheDocument();
  });

  it("toggles a feature flag param and keeps the rest of the flag", async () => {
    const user = userEvent.setup();
    const setFeatureFlag = jest.fn();
    const atom = { enabled: true, url: "https://www.ledger.com/atom" };
    render(
      <DeviceOnboarding
        {...buildProps({
          featureFlag: { enabled: true, params: { offerLedgerSync: false, atom } },
          setFeatureFlag,
        })}
      />,
    );

    await user.click(screen.getByRole("radio", { name: headerCopy.config }));
    expect(screen.getByText(featureFlagCopy.title)).toBeInTheDocument();
    expect(screen.getByRole("switch", { name: "enabled" })).toBeChecked();
    await user.click(screen.getByRole("switch", { name: "params.offerLedgerSync" }));

    expect(setFeatureFlag).toHaveBeenCalledWith({
      enabled: true,
      params: { offerLedgerSync: true, atom },
    });
  });

  it("edits the fields of an object param such as atom", async () => {
    const user = userEvent.setup();
    const setFeatureFlag = jest.fn();
    const atom = { enabled: false, url: "" };
    render(
      <DeviceOnboarding
        {...buildProps({ featureFlag: { enabled: true, params: { atom } }, setFeatureFlag })}
      />,
    );

    await user.click(screen.getByRole("radio", { name: headerCopy.config }));
    await user.click(screen.getByRole("switch", { name: "params.atom.enabled" }));
    expect(setFeatureFlag).toHaveBeenLastCalledWith({
      enabled: true,
      params: { atom: { enabled: true, url: "" } },
    });

    await user.type(screen.getByLabelText("params.atom.url"), "h");
    expect(setFeatureFlag).toHaveBeenLastCalledWith({
      enabled: true,
      params: { atom: { enabled: false, url: "h" } },
    });
  });

  it("offers the remote flag again only while a local change replaces it", async () => {
    const user = userEvent.setup();
    const resetFeatureFlag = jest.fn();
    const props = buildProps({
      featureFlag: { enabled: true, params: { offerLedgerSync: false } },
      setFeatureFlag: jest.fn(),
      resetFeatureFlag,
    });
    const { rerender } = render(<DeviceOnboarding {...props} isFeatureFlagOverridden={false} />);

    await user.click(screen.getByRole("radio", { name: headerCopy.config }));
    expect(screen.queryByText(featureFlagSourceCopy.reset)).not.toBeInTheDocument();

    rerender(<DeviceOnboarding {...props} isFeatureFlagOverridden />);
    await user.click(screen.getByRole("button", { name: featureFlagSourceCopy.reset }));

    expect(resetFeatureFlag).toHaveBeenCalledTimes(1);
  });

  it("keeps each switch on the config tab, with a short line under its name", async () => {
    const user = userEvent.setup();
    render(
      <DeviceOnboarding
        {...buildProps({
          status: "running",
          state: "readingState",
          sendableEvents: [{ event: { type: "CONTINUE" } }],
        })}
      />,
    );

    expect(screen.getByRole("button", { name: "CONTINUE" })).toBeInTheDocument();
    expect(screen.queryByText(overrideCopy.title)).not.toBeInTheDocument();
    await user.click(screen.getByRole("radio", { name: headerCopy.config }));
    expect(screen.getByText(overrideCopy.title)).toBeInTheDocument();
    expect(screen.getByText(overrideCopy.genuine)).toBeInTheDocument();
    expect(screen.getByText(overrideCopy.firmware)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "CONTINUE" })).not.toBeInTheDocument();
  });

  it("shows the whole run: the device, the context, the log and the exit", async () => {
    render(
      <DeviceOnboarding
        {...buildProps({
          status: "exited",
          device: { name: "Ledger Flex", modelId: "europa", sessionId: "session-1", wired: false },
          state: "exited",
          machineContext: { isOnboarded: true, verdictMatchesSession: false },
          log: [
            {
              state: "exited",
              event: {
                id: "first",
                type: "STEP_CHANGED",
                at: 0,
                detail: { kind: "step", step: "pin" },
              },
            },
            { state: "exited", event: { id: "quit", type: "QUIT", at: 1 } },
          ],
          exit: {
            reason: "offerLedgerSync",
            sessionId: "session-1",
            modelId: "europa",
          },
        })}
      />,
    );

    expect(screen.getByText("Ledger Flex · europa · BLE · session-1")).toBeInTheDocument();
    expect(screen.queryByText("verdictMatchesSession")).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: logCopy.context }));
    expect(screen.getByText("verdictMatchesSession")).toBeInTheDocument();
    expect(screen.queryByText("sessionId")).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: logCopy.exit }));
    expect(screen.getByText("offerLedgerSync")).toBeInTheDocument();
    expect(screen.getByText("sessionId")).toBeInTheDocument();
    expect(screen.getByText("pin")).toBeInTheDocument();
  });

  it("lists the payload when the event line is opened, and an object when it is opened", async () => {
    const user = userEvent.setup();
    render(
      <DeviceOnboarding
        {...buildProps({
          state: "readingState",
          log: [
            {
              state: "readingState",
              event: {
                id: "read",
                type: "DEVICE_STATE_READ",
                at: 1,
                payload: { firmwareVersion: "1.7.0", state: { currentOnboardingStep: "pin" } },
              },
            },
          ],
        })}
      />,
    );

    expect(screen.queryByText("firmwareVersion")).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /DEVICE_STATE_READ/ }));
    expect(screen.getByText("1.7.0")).toBeInTheDocument();
    expect(screen.queryByText("currentOnboardingStep")).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /^state/ }));
    expect(screen.getByText("currentOnboardingStep")).toBeInTheDocument();
    expect(screen.getByText("(1)")).toBeInTheDocument();
    expect(screen.getByText("pin")).toBeInTheDocument();
  });

  it("exports every event in the log", async () => {
    render(
      <DeviceOnboarding
        {...buildProps({
          state: "readingState",
          log: [
            { state: "readingState", event: { id: "first", type: "SESSION_READY", at: 1 } },
            {
              state: "readingState",
              event: { id: "second", type: "FIRMWARE_CHECK_FAILED", at: 2 },
            },
          ],
        })}
      />,
    );
    const link = document.createElement("a");
    const click = jest.spyOn(link, "click").mockImplementation();
    jest.spyOn(document, "createElement").mockReturnValueOnce(link);

    await userEvent.click(screen.getByRole("button", { name: logCopy.export }));

    expect(click).toHaveBeenCalledTimes(1);
    expect(link.download).toBe("device-onboarding-logs.json");
    const content = decodeURIComponent(link.href.split(",")[1]);
    expect(JSON.parse(content)).toMatchObject({
      state: "readingState",
      log: [{ event: { id: "first" } }, { event: { id: "second" } }],
    });
  });

  it("surfaces a host error", () => {
    render(<DeviceOnboarding {...buildProps({ error: "Bluetooth is off" })} />);

    expect(screen.getByText("Bluetooth is off")).toBeInTheDocument();
  });
});
