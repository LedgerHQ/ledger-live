import { isHttpError } from "./service-errors";

type TrackedRequest = {
  url: string;
  method: string | undefined;
  status?: number;
  isJsonAnswer?: boolean;
};

const PROXY_AUTHENTICATION_REQUIRED = 407;

export function isRefusal(status: number | undefined): boolean {
  return (
    status !== undefined &&
    status >= 400 &&
    status < 500 &&
    status !== PROXY_AUTHENTICATION_REQUIRED
  );
}

function isServiceRefusal(error: Error, { method, status, isJsonAnswer }: TrackedRequest): boolean {
  const isProxyDenial = status === 403 && !isJsonAnswer;
  if (!isRefusal(status) || isProxyDenial) return false;
  const isSignInWithCredentials = method === "POST";
  return isHttpError(error) || isSignInWithCredentials;
}

function withHostOfNetworkFailure(error: unknown, request: TrackedRequest | undefined): unknown {
  if (!request || !(error instanceof Error)) return error;
  const { url, status } = request;
  const hostAnswered = status !== undefined && status < 400;
  if (hostAnswered || isServiceRefusal(error, request)) return error;
  return Object.assign(error, { url, status });
}

async function waitForWholeBody(response: Response): Promise<void> {
  await response.clone().arrayBuffer();
}

export function trackRequests(signal?: AbortSignal) {
  let last: TrackedRequest | undefined;
  const trackedFetch = async (input: string | URL, init?: RequestInit) => {
    const request: TrackedRequest = { url: input.toString(), method: init?.method };
    last = request;
    const response = await fetch(input, signal ? { ...init, signal } : init);
    await waitForWholeBody(response);
    request.status = response.status;
    request.isJsonAnswer = response.headers.get("content-type")?.includes("json");
    return response;
  };
  return {
    fetch: trackedFetch as typeof fetch,
    withHostOfFailure: (error: unknown) => withHostOfNetworkFailure(error, last),
  };
}
