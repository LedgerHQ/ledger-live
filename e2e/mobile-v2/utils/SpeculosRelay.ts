import http from "node:http";
import https from "node:https";

type SpeculosRelay = { port: number; target: URL };

let relay: Promise<SpeculosRelay> | undefined;

/**
 * Lets a device that cannot reach Speculinho use a session through this machine. Requests keep
 * their own session token, so Speculinho still checks each of them.
 * @returns the loopback port to forward to the device; it stays the same for later sessions.
 */
export async function relaySpeculos(address: string): Promise<number> {
  const target = new URL(address);
  relay ??= startRelay(target);
  const started = await relay;
  started.target = target;
  return started.port;
}

function startRelay(target: URL): Promise<SpeculosRelay> {
  return new Promise((resolve, reject) => {
    const started: SpeculosRelay = { port: 0, target };
    const server = http.createServer((request, response) =>
      relayRequest(request, response, started.target),
    );
    server.once("error", reject);
    server.listen(0, "127.0.0.1", () => {
      const address = server.address();
      if (!address || typeof address === "string") {
        reject(new Error("The Speculos relay has no port"));
        return;
      }
      started.port = address.port;
      resolve(started);
    });
    server.unref();
  });
}

function relayRequest(request: http.IncomingMessage, response: http.ServerResponse, target: URL) {
  const { request: send } = target.protocol === "https:" ? https : http;
  const upstream = send(
    target,
    {
      method: request.method,
      path: request.url,
      headers: { ...request.headers, host: target.host },
    },
    answer => {
      response.writeHead(answer.statusCode ?? 502, answer.headers);
      answer.pipe(response);
    },
  );
  upstream.on("error", () => {
    if (response.headersSent) response.destroy();
    else response.writeHead(502).end("Speculos is unreachable");
  });
  response.on("close", () => upstream.destroy());
  request.pipe(upstream);
}
