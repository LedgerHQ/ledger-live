export type StateTree = Readonly<Record<string, unknown>>;

export type ApplicationStateToolProps = Readonly<{
  state: StateTree;
  onConfirm: (state: StateTree) => void;
  onExport: () => void;
  onDebug?: () => void;
}>;
