import React, { useState } from "react";
import { Box, Divider, Pressable, Text } from "@ledgerhq/lumen-ui-rnative";
import { ChevronDown, ChevronRight, Code, PenEdit } from "@ledgerhq/lumen-ui-rnative/symbols";
import isEmpty from "lodash/isEmpty";

type StateNodeProps = Readonly<{
  data: unknown;
  path?: string;
  onEdit: (path: string, type?: string) => void;
}>;

type LeafProps = Readonly<{
  path: string;
  label: string;
  value: unknown;
  Icon: typeof Code;
  onPress: (path: string, type?: string) => void;
}>;

function Leaf({ path, label, value, Icon, onPress }: LeafProps) {
  return (
    <Pressable
      onPress={() => onPress(path, typeof value)}
      lx={{
        flexDirection: "row",
        alignItems: "center",
        gap: "s16",
        paddingHorizontal: "s16",
        paddingVertical: "s12",
      }}
    >
      <Icon size={20} />
      <Box lx={{ flex: 1, gap: "s4" }}>
        <Text typography="body2SemiBold" lx={{ color: "base" }}>
          {label}
        </Text>
        {value !== undefined ? (
          <>
            <Text typography="body3" lx={{ color: "muted" }}>
              {typeof value}
            </Text>
            <Text typography="body2" selectable lx={{ color: "base" }}>
              {String(value)}
            </Text>
          </>
        ) : null}
      </Box>
    </Pressable>
  );
}

export function StateNode({ data, path, onEdit }: StateNodeProps) {
  const [openPaths, setOpenPaths] = useState<ReadonlySet<string>>(new Set());
  const toggle = (rowPath: string) =>
    setOpenPaths(current => {
      const next = new Set(current);
      if (!next.delete(rowPath)) next.add(rowPath);
      return next;
    });

  return (
    <Box>
      {Object.keys(data ?? {}).map(key => {
        const rowPath = path ? `${path}.${key}` : key;
        const value: unknown = Reflect.get(data as object, key);
        const isObject = typeof value === "object";
        const isOpen = openPaths.has(rowPath);
        const Icon = isObject
          ? isEmpty(value)
            ? Code
            : isOpen
              ? ChevronDown
              : ChevronRight
          : PenEdit;

        return (
          <Box
            key={rowPath}
            lx={path ? { borderStartWidth: "s2", borderColor: "muted" } : undefined}
          >
            <Leaf
              path={rowPath}
              label={key}
              value={isObject ? undefined : value}
              Icon={Icon}
              onPress={isObject ? toggle : onEdit}
            />
            <Divider />
            {isObject && isOpen && value ? (
              <StateNode data={value} path={rowPath} onEdit={onEdit} />
            ) : null}
          </Box>
        );
      })}
    </Box>
  );
}
