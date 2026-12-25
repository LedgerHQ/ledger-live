export type FirebaseProjectAppearance = "success" | "warning" | "accent-subtle" | "gray";

export function getFirebaseProjectAppearance(project: string): FirebaseProjectAppearance {
  if (project.endsWith("-production")) return "success";
  if (project.endsWith("-staging")) return "warning";
  if (project.endsWith("-development")) return "accent-subtle";
  return "gray";
}
