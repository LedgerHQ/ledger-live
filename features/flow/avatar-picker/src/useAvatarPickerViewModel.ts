import { useCallback, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
  AvatarColorIdSchema,
  AvatarIconIdSchema,
  resolveAvatar,
  selectAvatar,
  setAvatar,
  type AvatarColorId,
  type AvatarIconId,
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
import { humanizeId } from "./logic/humanizeId";
import { useAvatarPickerCopy } from "./copy/useAvatarPickerCopy";
import type { AvatarPickerProps } from "./AvatarPicker.types";
import type { AvatarPickerViewProps } from "./AvatarPickerView.types";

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
  const [pending, setPending] = useState<Partial<ResolvedAvatar>>({});
  const [wasOpen, setWasOpen] = useState(isOpen);

  if (wasOpen !== isOpen) {
    setWasOpen(isOpen);
    if (!isOpen) setPending({});
  }

  const draft = useMemo<ResolvedAvatar>(
    () => ({ icon: pending.icon ?? saved.icon, color: pending.color ?? saved.color }),
    [pending.icon, pending.color, saved.icon, saved.color],
  );

  const iconRows = useMemo(
    () =>
      chunk(catalogue?.icons ?? [], ICONS_PER_ROW).map(row =>
        row
          .map(id => AvatarIconIdSchema.parse(id))
          .map(id => ({
            id,
            label: humanizeId(id),
            url: getAvatarIconThumbnailUrl(id),
            isSelected: id === draft.icon,
          })),
      ),
    [catalogue, draft.icon],
  );

  const colors = useMemo(
    () =>
      (catalogue?.colors ?? [])
        .map(id => AvatarColorIdSchema.parse(id))
        .map(id => ({
          id,
          label: humanizeId(id),
          url: getAvatarColorSwatchUrl(id),
          isSelected: id === draft.color,
        })),
    [catalogue, draft.color],
  );

  const onSelectIcon = useCallback((icon: AvatarIconId) => {
    setPending(current => ({ ...current, icon }));
  }, []);

  const onSelectColor = useCallback((color: AvatarColorId) => {
    setPending(current => ({ ...current, color }));
  }, []);

  const onCloseAndDiscard = useCallback(() => {
    setPending({});
    onClose();
  }, [onClose]);

  const onApply = useCallback(() => {
    if (catalogue === undefined) return;
    dispatch(setAvatar(draft));
    track("button_clicked", {
      button: "apply",
      page: AVATAR_SELECTION_PAGE,
      icon: draft.icon,
      colour: draft.color,
    });
    onCloseAndDiscard();
  }, [catalogue, dispatch, draft, onCloseAndDiscard]);

  const onRetry = useCallback(() => {
    if (catalogueState.status === "error") catalogueState.retry();
  }, [catalogueState]);

  return {
    isOpen,
    status: catalogueState.status,
    loadingLabel: copy.loadingLabel,
    errorLabel: copy.errorLabel,
    retryLabel: copy.retryLabel,
    title: copy.title,
    caption: copy.caption,
    applyLabel: copy.applyLabel,
    previewUrl: getAvatarUrl(draft),
    previewAlt: copy.previewAlt,
    iconsGroupLabel: copy.iconsGroupLabel,
    colorsGroupLabel: copy.colorsGroupLabel,
    iconRows,
    colors,
    onClose: onCloseAndDiscard,
    onSelectIcon,
    onSelectColor,
    onApply,
    onRetry,
  };
}
