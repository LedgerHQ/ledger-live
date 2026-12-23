import { DEVICE_ONBOARDING_CONNECT_ROUTE } from "./routes";

const BLACK_CANVAS_PATHS = new Set(["/onboarding", "/onboarding/", "/onboarding/welcome"]);

export function hasBlackCanvas(pathname: string): boolean {
  return BLACK_CANVAS_PATHS.has(pathname) || pathname.startsWith(DEVICE_ONBOARDING_CONNECT_ROUTE);
}
