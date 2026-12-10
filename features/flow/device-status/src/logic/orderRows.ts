import type { DeviceStatusRow, DeviceStatusRowStatus } from "../DeviceStatus.types";

const GROUP_RANK: Record<DeviceStatusRowStatus, number> = {
  connected: 0,
  available: 1,
  unavailable: 2,
};

const rankOf = (row: DeviceStatusRow): number => (row.isActive ? -1 : GROUP_RANK[row.status]);

/** Active first, then Connected, Available and Known; the input order breaks ties. */
export function sortRows(rows: ReadonlyArray<DeviceStatusRow>): ReadonlyArray<string> {
  return rows
    .map((row, index) => ({ row, index }))
    .sort((a, b) => rankOf(a.row) - rankOf(b.row) || a.index - b.index)
    .map(({ row }) => row.key);
}

/**
 * Keeps the order frozen while the sheet is open (PRD STS-16): rows keep their place, and a row
 * that moves to another group or appears goes to the end of its group.
 */
export function orderRows(
  rows: ReadonlyArray<DeviceStatusRow>,
  frozen: Readonly<{ keys: ReadonlyArray<string>; status: Readonly<Record<string, string>> }>,
): ReadonlyArray<DeviceStatusRow> {
  const position = (row: DeviceStatusRow): number => {
    const index = frozen.keys.indexOf(row.key);
    const hasMoved = index === -1 || frozen.status[row.key] !== row.status;
    return hasMoved ? frozen.keys.length + index + 1 : index;
  };
  return [...rows].sort((a, b) => position(a) - position(b));
}
