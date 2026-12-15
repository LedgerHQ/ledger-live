const KEY_READER = 0x01;
const KEY_CREATOR = 0x02;

export const APP_18_APPLICATION_ID = 18;

// The Ledger Sync device app signs only this or 0x00 for an App-18 member (NTTVS-1346).
export const APP_18_MEMBER_PERMISSIONS = KEY_READER | KEY_CREATOR;

// The trustchain root's path in the backend's listing, as the SDK reads it to pick the root.
export const TRUSTCHAIN_ROOT_PATH = "m/";
