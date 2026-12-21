import { useCallback, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
  AvatarColorIdSchema,
  AvatarIconIdSchema,
  resolveAvatar,
  selectAvatar,
  setAvatar,
  type AvatarCatalogue,
  type ResolvedAvatar,
} from "@domain/entity-avatar";
import {
  getAvatarColorSwatchUrl,
  getAvatarIconThumbnailUrl,
  getAvatarUrl,
  useAvatarCatalogue,
} from "@features/platform-avatar";
import { track } from "@shared/analytics";
import { AVATAR_SELECTION_PAGE, ICONS_PER_ROW } from "./constants";
import { chunk } from "./logic/chunk";
import { useAvatarPickerCopy } from "./copy/useAvatarPickerCopy";
import type { AvatarPickerProps } from "./AvatarPicker.types";
import type { AvatarPickerViewProps } from "./AvatarPickerView.types";

function usePickerOptions(
  catalogue: AvatarCatalogue | undefined,
  select: (change: Partial<ResolvedAvatar>) => void,
): Pick<AvatarPickerViewProps, "iconRows" | "colors"> {
  return useMemo(() => {
    if (!catalogue) return { iconRows: [], colors: [] };

    const icons = catalogue.icons.map(value => {
      const id = AvatarIconIdSchema.parse(value);
      return { id, url: getAvatarIconThumbnailUrl(id), onSelect: () => select({ icon: id }) };
    });
    const colors = catalogue.colors.map(value => {
      const id = AvatarColorIdSchema.parse(value);
      return { id, url: getAvatarColorSwatchUrl(id), onSelect: () => select({ color: id }) };
    });
    return { iconRows: chunk(icons, ICONS_PER_ROW), colors };
  }, [catalogue, select]);
}

export function useAvatarPickerViewModel({
  isOpen,
  onClose,
}: AvatarPickerProps): AvatarPickerViewProps {
  const copy = useAvatarPickerCopy();
  const dispatch = useDispatch();
  const catalogueState = useAvatarCatalogue({ isEnabled: isOpen });
  const catalogue = catalogueState.status === "ready" ? catalogueState.catalogue : undefined;
  const stored = useSelector(selectAvatar);
  const saved = useMemo(() => resolveAvatar(stored, catalogue), [stored, catalogue]);
  const [pending, setPending] = useState<Partial<ResolvedAvatar>>();
  if (!isOpen && pending) setPending(undefined);

  const selected = useMemo<ResolvedAvatar>(() => ({ ...saved, ...pending }), [saved, pending]);
  const select = useCallback((change: Partial<ResolvedAvatar>) => {
    setPending(current => ({ ...current, ...change }));
  }, []);
  const { iconRows, colors } = usePickerOptions(catalogue, select);

  const onCloseAndDiscard = useCallback(() => {
    setPending(undefined);
    onClose();
  }, [onClose]);

  const onApply = useCallback(() => {
    if (!catalogue) return;
    dispatch(setAvatar(selected));
    track("button_clicked", {
      button: "apply",
      page: AVATAR_SELECTION_PAGE,
      icon: selected.icon,
      colour: selected.color,
    });
    onCloseAndDiscard();
  }, [catalogue, dispatch, selected, onCloseAndDiscard]);

  const onRetry = useCallback(() => {
    if (catalogueState.status === "error") catalogueState.retry();
  }, [catalogueState]);

  return {
    ...copy,
    isOpen,
    status: catalogueState.status,
    previewUrl: getAvatarUrl(selected),
    iconRows,
    colors,
    selected,
    onClose: onCloseAndDiscard,
    onApply,
    onRetry,
  };
}
