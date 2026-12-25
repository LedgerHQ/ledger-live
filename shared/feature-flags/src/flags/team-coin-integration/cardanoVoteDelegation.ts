import { flag } from "../../define";

/**
 * Gates Cardano vote delegation on the account page: the dashboard and its entry points.
 * Transaction history is never gated. Desktop and mobile share it; `desktop_version` and
 * `mobile_version` enable it per app.
 */
export const cardanoVoteDelegation = flag();
