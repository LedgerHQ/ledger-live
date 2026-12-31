import type { DeviceStatusRow } from "../DeviceStatus.types";
import { freezeOrder, orderRows } from "./orderRows";

const row = (
  key: string,
  status: DeviceStatusRow["status"],
  isActive = false,
): DeviceStatusRow => ({
  key,
  name: key,
  glyph: "nano",
  status,
  isActive,
});

const keysOf = (rows: ReadonlyArray<DeviceStatusRow>) => rows.map(({ key }) => key);

describe("freezeOrder", () => {
  it("puts the active device first, then Connected, Available and Not connected", () => {
    const rows = [
      row("stax", "unavailable"),
      row("flex", "available"),
      row("nano-x", "connected"),
      row("flex-2", "connected", true),
    ];

    expect(freezeOrder(rows).keys).toEqual(["flex-2", "nano-x", "flex", "stax"]);
  });
});

describe("orderRows", () => {
  it("moves only the check when the active device changes", () => {
    const opened = [row("flex-2", "connected", true), row("nano-x", "connected")];
    const switched = [row("flex-2", "connected"), row("nano-x", "connected", true)];

    expect(keysOf(orderRows(switched, freezeOrder(opened)))).toEqual(["flex-2", "nano-x"]);
  });

  it("puts a device that just connected after the other connected devices", () => {
    const opened = [
      row("flex-2", "connected", true),
      row("stax", "unavailable"),
      row("flex", "available"),
      row("nano-x", "connected"),
    ];
    const connected = [
      row("flex-2", "connected"),
      row("stax", "unavailable"),
      row("flex", "connected", true),
      row("nano-x", "connected"),
    ];

    expect(keysOf(orderRows(connected, freezeOrder(opened)))).toEqual([
      "flex-2",
      "nano-x",
      "flex",
      "stax",
    ]);
  });

  it("keeps the active device first when it drops", () => {
    const opened = [row("nano-x", "connected", true), row("flex", "connected")];
    const dropped = [row("nano-x", "unavailable", true), row("flex", "connected")];

    expect(keysOf(orderRows(dropped, freezeOrder(opened)))).toEqual(["nano-x", "flex"]);
  });
});
