export type NetworkCheckStatus = "success" | "error" | "loading";

export type NetworkToolProps = Readonly<{
  checks: readonly Readonly<{ title: string; status: NetworkCheckStatus }>[];
}>;
