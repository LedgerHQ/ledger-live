export type Route = {
  method?: string;
  /** URL path pattern to match (string = substring, RegExp = test against pathname+search) */
  match: RegExp | string;
  response: unknown;
  /** Runs before the route answers; a returned `Response` replaces `response`/`status`. */
  onRequest?: (request: Request) => void | Response | Promise<void | Response>;
  status?: number;
  headers?: Record<string, string>;
};

export class MockServer {
  private _server: ReturnType<typeof Bun.serve> | null = null;
  private _port = 0;
  readonly unmatched: string[] = [];

  constructor(private readonly routes: Route[]) {}

  /** Returns unmatched requests seen so far and clears the list. */
  takeUnmatched(): string[] {
    return this.unmatched.splice(0);
  }

  start(): void {
    const { routes, unmatched } = this;
    const server = Bun.serve({
      port: 0,
      async fetch(req) {
        const url = new URL(req.url);
        const pathAndQuery = url.pathname + url.search;

        for (const route of routes) {
          const matches =
            typeof route.match === "string"
              ? url.pathname.includes(route.match)
              : route.match.test(pathAndQuery);

          if (matches && (!route.method || route.method === req.method)) {
            const override = await route.onRequest?.(req);
            if (override) return override;
            return Response.json(route.response, {
              status: route.status ?? 200,
              headers: { "Content-Type": "application/json", ...(route.headers ?? {}) },
            });
          }
        }

        const entry = `${req.method} ${url.pathname}`;
        unmatched.push(entry);
        console.warn(`[mock-server] UNMATCHED: ${entry}`);
        return new Response(`[mock-server] 404 Not Found: ${entry}`, {
          status: 404,
        });
      },
    });
    this._server = server;
    this._port = server.port ?? 0;
  }

  stop(): void {
    this._server?.stop();
    this._server = null;
    this._port = 0;
  }

  get port(): number {
    if (!this._server) throw new Error("MockServer not started");
    return this._port;
  }
}
