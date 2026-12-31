import type { DeviceStatusRow, DeviceStatusRowStatus } from "../DeviceStatus.types";

const ACTIVE_RANK = -1;

const GROUP_RANK: Record<DeviceStatusRowStatus, number> = {
  connected: 0,
  available: 1,
  unavailable: 2,
};

const rankOf = (row: DeviceStatusRow): number =>
  row.isActive ? ACTIVE_RANK : GROUP_RANK[row.status];

export type FrozenOrder = Readonly<{
  keys: ReadonlyArray<string>;
  status: Readonly<Record<string, DeviceStatusRowStatus>>;
  rank: Readonly<Record<string, number>>;
}>;

/** Active first, then Connected, Available and Not connected; the input order breaks ties. */
export function freezeOrder(rows: ReadonlyArray<DeviceStatusRow>): FrozenOrder {
  return {
    keys: rows
      .map((row, index) => ({ row, index }))
      .sort((a, b) => rankOf(a.row) - rankOf(b.row) || a.index - b.index)
      .map(({ row }) => row.key),
    status: Object.fromEntries(rows.map(({ key, status }) => [key, status])),
    rank: Object.fromEntries(rows.map(row => [row.key, rankOf(row)])),
  };
}

/**
 * Keeps the order frozen while the sheet is open (PRD STS-16): switching moves only the check, the
 * active device keeps its place when it drops, and a row whose status changed joins the end of its
 * new status.
 */
export function orderRows(
  rows: ReadonlyArray<DeviceStatusRow>,
  frozen: FrozenOrder,
): ReadonlyArray<DeviceStatusRow> {
  const placeOf = (row: DeviceStatusRow) => {
    const index = frozen.keys.indexOf(row.key);
    const wasActive = frozen.rank[row.key] === ACTIVE_RANK;
    const keepsPlace =
      index !== -1 && (frozen.status[row.key] === row.status || (wasActive && row.isActive));
    return keepsPlace
      ? { rank: frozen.rank[row.key], hasMoved: 0, index }
      : { rank: GROUP_RANK[row.status], hasMoved: 1, index };
  };
  return [...rows]
    .map(row => ({ row, place: placeOf(row) }))
    .sort(
      (a, b) =>
        a.place.rank - b.place.rank ||
        a.place.hasMoved - b.place.hasMoved ||
        a.place.index - b.place.index,
    )
    .map(({ row }) => row);
}
