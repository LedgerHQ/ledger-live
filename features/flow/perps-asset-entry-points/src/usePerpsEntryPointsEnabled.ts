import { useServicesEntryPointsFeature } from "@features/flow-portfolio-services-entry-points";

export function usePerpsEntryPointsEnabled(): boolean {
  const { services } = useServicesEntryPointsFeature();
  return services.includes("perps");
}
