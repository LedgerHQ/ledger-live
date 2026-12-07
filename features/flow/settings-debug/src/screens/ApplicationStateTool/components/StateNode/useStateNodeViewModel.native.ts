import { useState } from "react";
import isEmpty from "lodash/isEmpty";

export type StateNodeProps = Readonly<{
  data: unknown;
  path?: string;
  onEdit: (path: string, type?: string) => void;
}>;

export type StateRowIcon = "edit" | "empty" | "open" | "closed";

function getRowIcon({
  isObject,
  isEmpty,
  isOpen,
}: Readonly<{ isObject: boolean; isEmpty: boolean; isOpen: boolean }>): StateRowIcon {
  if (!isObject) return "edit";
  if (isEmpty) return "empty";
  return isOpen ? "open" : "closed";
}

function formatPrimitive(value: unknown): string | undefined {
  const isPrimitive =
    typeof value === "string" ||
    typeof value === "number" ||
    typeof value === "boolean" ||
    typeof value === "bigint";
  return isPrimitive ? String(value) : undefined;
}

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
    const icon = getRowIcon({ isObject, isEmpty: isEmpty(value), isOpen });

    return {
      rowPath,
      label: key,
      valueType: isObject ? undefined : typeof value,
      valueText: isObject ? undefined : formatPrimitive(value),
      icon,
      children: isObject && isOpen && value ? value : undefined,
      onPress: () => (isObject ? toggle(rowPath) : onEdit(rowPath, typeof value)),
    };
  });

  return { rows, isNested: path !== undefined };
}
