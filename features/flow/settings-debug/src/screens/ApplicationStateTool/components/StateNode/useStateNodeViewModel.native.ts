import { useState } from "react";
import isEmpty from "lodash/isEmpty";

export type StateNodeProps = Readonly<{
  data: unknown;
  path?: string;
  onEdit: (path: string, type?: string) => void;
}>;

export type StateRowIcon = "edit" | "empty" | "open" | "closed";

export function useStateNodeViewModel({ data, path, onEdit }: StateNodeProps) {
  const [openPaths, setOpenPaths] = useState<ReadonlySet<string>>(new Set());

  const toggle = (rowPath: string) =>
    setOpenPaths(current => {
      const next = new Set(current);
      if (!next.delete(rowPath)) next.add(rowPath);
      return next;
    });

  const rows = Object.keys(data ?? {}).map(key => {
    const rowPath = path ? `${path}.${key}` : key;
    const value: unknown = Reflect.get(data as object, key);
    const isObject = typeof value === "object";
    const isOpen = openPaths.has(rowPath);
    const icon: StateRowIcon = !isObject
      ? "edit"
      : isEmpty(value)
        ? "empty"
        : isOpen
          ? "open"
          : "closed";

    return {
      rowPath,
      label: key,
      value: isObject ? undefined : value,
      icon,
      children: isObject && isOpen && value ? value : undefined,
      onPress: () => (isObject ? toggle(rowPath) : onEdit(rowPath, typeof value)),
    };
  });

  return { rows, isNested: path !== undefined };
}
