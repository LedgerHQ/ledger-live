import { render, screen } from "@support/jest/devtools/web";
import { mockTransport } from "jest/mocks/transport";
import { ConnectionStatus } from "./ConnectionStatus";

describe("ConnectionStatus", () => {
  it.each([
    ["connecting", "Connecting"],
    ["open", "Connected"],
    ["closed", "Disconnected"],
    ["error", "Offline"],
    ["idle", "Idle"],
  ] as const)("shows %s as %s", (status, label) => {
    render(<ConnectionStatus transport={mockTransport({ status })} />);
    expect(screen.getByText(label)).toBeInTheDocument();
  });

  it("appends the platform of a known target", () => {
    render(<ConnectionStatus transport={mockTransport()} target="lld" />);
    expect(screen.getByText("Connected · lld · Desktop")).toBeInTheDocument();
  });

  it("appends an unknown target as is", () => {
    render(<ConnectionStatus transport={mockTransport()} target="custom" />);
    expect(screen.getByText("Connected · custom")).toBeInTheDocument();
  });
});
