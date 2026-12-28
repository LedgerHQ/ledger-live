const KEY_READER = 0x01;
const KEY_CREATOR = 0x02;
const OWNER = 0xffffffff;
const CAN_ADD_BLOCK = 0x04;

export const APP_18_APPLICATION_ID = 18;

// The Ledger Sync device app signs only this or 0x00 for an App-18 member (NTTVS-1346).
export const APP_18_MEMBER_PERMISSIONS = KEY_READER | KEY_CREATOR;

// The trustchain root's path in the backend's listing, as the SDK reads it to pick the root.
export const TRUSTCHAIN_ROOT_PATH = "m/";

// The BFF tells agents from users by this identify-only bitmask under the App-18 path.
export const APP_18_AGENT_PERMISSIONS = 0x00;

// The device takes an AddMember APDU of 255 bytes at most, and the command adds 45 to the name. Drop
// `encodeDeviceMemberName` once the SDK caps member names at 210 bytes.
export const MEMBER_NAME_MAX_BYTES = 210;

// As the web app: the firmware adds an App-16 member only as OWNER, with or without CAN_ADD_BLOCK.
export const APP_16_AGENT_PERMISSIONS = (OWNER & ~CAN_ADD_BLOCK) >>> 0;
