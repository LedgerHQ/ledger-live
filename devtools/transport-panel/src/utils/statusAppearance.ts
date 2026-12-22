import type { ConnectionStatus } from "@devtools/transport";

export const STATUS_APPEARANCE: Record<ConnectionStatus, "gray" | "warning" | "success" | "error"> =
  {
    idle: "gray",
    connecting: "warning",
    open: "success",
    closed: "gray",
    error: "error",
  };
