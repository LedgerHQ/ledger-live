export const EXPLORER_PROBE_TIMEOUT_MS = 5000;

export type ExplorerStatusTransport = (url: string) => Promise<number>;

const fetchStatus: ExplorerStatusTransport = async url => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), EXPLORER_PROBE_TIMEOUT_MS);
  try {
    const response = await fetch(url, { method: "GET", signal: controller.signal });
    return response.status;
  } finally {
    clearTimeout(timer);
  }
};

let transport: ExplorerStatusTransport = fetchStatus;

export function setExplorerStatusTransport(newTransport: ExplorerStatusTransport): void {
  transport = newTransport;
}

export function getExplorerStatusTransport(): ExplorerStatusTransport {
  return transport;
}
