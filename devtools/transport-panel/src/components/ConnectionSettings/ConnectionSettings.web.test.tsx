import { render, screen, fireEvent } from "@support/jest/devtools/web";
import { mockTransport, mockTransportPanelProps } from "jest/mocks/transport";
import { ConnectionSettings } from "./ConnectionSettings";

const envelope = (seq: number, kind: string, payload: unknown) => ({
  id: `m-${seq}`,
  seq,
  ts: 0,
  origin: "local",
  kind,
  payload,
});

describe("ConnectionSettings", () => {
  it("shows the connection status in a tag", () => {
    const transport = mockTransport({ status: "connecting" });
    render(<ConnectionSettings {...mockTransportPanelProps({ transport })} />);
    expect(screen.getByText("connecting")).toBeInTheDocument();
  });

  it("shows the role", () => {
    render(<ConnectionSettings {...mockTransportPanelProps({ role: "host" })} />);
    expect(screen.getByText("Role")).toBeInTheDocument();
    expect(screen.getByText("host")).toBeInTheDocument();
  });

  it("calls setHubUrl when the relay URL changes", () => {
    const setHubUrl = jest.fn();
    render(<ConnectionSettings {...mockTransportPanelProps({ setHubUrl })} />);
    fireEvent.change(screen.getByLabelText("Relay URL"), { target: { value: "ws://other:1" } });
    expect(setHubUrl).toHaveBeenCalledWith("ws://other:1");
  });

  it("restarts the transport on the current url when Reconnect is clicked", () => {
    const transport = mockTransport();
    render(<ConnectionSettings {...mockTransportPanelProps({ transport })} />);
    fireEvent.click(screen.getByRole("button", { name: "Reconnect" }));
    expect(transport.setUrl).toHaveBeenCalledWith(transport.getState().url);
  });

  it("shows the target select only for a tool", () => {
    const { rerender } = render(
      <ConnectionSettings {...mockTransportPanelProps({ role: "tool" })} />,
    );
    expect(screen.getByText("Target app")).toBeInTheDocument();
    rerender(<ConnectionSettings {...mockTransportPanelProps({ role: "host" })} />);
    expect(screen.queryByText("Target app")).not.toBeInTheDocument();
  });

  it("labels known apps with their platform", () => {
    const props = mockTransportPanelProps({
      role: "tool",
      target: "1",
      devices: [
        { id: "1", name: "lld" },
        { id: "2", name: "lwm" },
      ],
    });
    render(<ConnectionSettings {...props} />);
    expect(screen.getByText("lld · Desktop")).toBeInTheDocument();
  });

  it("lists the latest messages, newest first, capped at five", () => {
    const history = Array.from({ length: 7 }, (_, i) => envelope(i + 1, "ping", { n: i + 1 }));
    const transport = mockTransport({ history });
    render(<ConnectionSettings {...mockTransportPanelProps({ transport })} />);
    const items = screen.getAllByRole("listitem");
    expect(items).toHaveLength(5);
    expect(items[0]).toHaveTextContent('#7 ping {"n":7}');
    expect(items[4]).toHaveTextContent("#3 ping");
  });

  it("orders messages by arrival, not by per-sender seq", () => {
    const history = [envelope(100, "old", {}), envelope(1, "new", {})];
    const transport = mockTransport({ history });
    render(<ConnectionSettings {...mockTransportPanelProps({ transport })} />);
    const items = screen.getAllByRole("listitem");
    expect(items[0]).toHaveTextContent("#1 new");
    expect(items[1]).toHaveTextContent("#100 old");
  });

  it("shows an empty state without messages", () => {
    render(<ConnectionSettings {...mockTransportPanelProps()} />);
    expect(screen.getByText("No messages yet")).toBeInTheDocument();
  });
});
