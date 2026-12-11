import type { DeviceStatusRow } from "../DeviceStatus.types";
import { orderRows, sortRows } from "./orderRows";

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

const freeze = (rows: ReadonlyArray<DeviceStatusRow>) => ({
  keys: sortRows(rows),
  status: Object.fromEntries(rows.map(({ key, status }) => [key, status])),
});

describe("sortRows", () => {
  it("puts the active device first, then Connected, Available and Known", () => {
    const rows = [
      row("stax", "unavailable"),
      row("flex", "available"),
      row("nano-x", "connected"),
      row("flex-2", "connected", true),
    ];

    expect(sortRows(rows)).toEqual(["flex-2", "nano-x", "flex", "stax"]);
  });
});

describe("orderRows", () => {
  it("keeps the order when the active device changes", () => {
    const opened = [row("flex-2", "connected", true), row("nano-x", "connected")];
    const switched = [row("flex-2", "connected"), row("nano-x", "connected", true)];

    expect(orderRows(switched, freeze(opened)).map(({ key }) => key)).toEqual(["flex-2", "nano-x"]);
  });

  it("puts a device that just connected at the end", () => {
    const opened = [
      row("flex-2", "connected", true),
      row("flex", "available"),
      row("nano-x", "connected"),
    ];
    const connected = [
      row("flex-2", "connected"),
      row("flex", "connected", true),
      row("nano-x", "connected"),
    ];

    expect(
      orderRows(connected, freeze(opened))
        .filter(({ status }) => status === "connected")
        .map(({ key }) => key),
    ).toEqual(["flex-2", "nano-x", "flex"]);
  });
});
