export function isRouteAllowedBeforeOnboarding(pathname: string): boolean {
  return (
    pathname.includes("onboarding") || pathname.includes("recover") || pathname.includes("settings")
  );
}
