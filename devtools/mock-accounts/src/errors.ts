/** A next page asked with a cursor this source never handed out for the account. */
export class MockCursorError extends Error {
  override name = "MockCursorError";
}

/** An `assetGate` read without the asset it asks about. */
export class MockAssetGateQueryError extends Error {
  override name = "MockAssetGateQueryError";
}
