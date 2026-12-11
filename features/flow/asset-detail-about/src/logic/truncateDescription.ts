export const DESCRIPTION_PREVIEW_LENGTH = 320;

const ELLIPSIS = "…";

export type DescriptionPreview = Readonly<{
  text: string;
  isTruncatable: boolean;
}>;
export function truncateDescription(description: string, isExpanded: boolean): DescriptionPreview {
  const isTruncatable = description.length > DESCRIPTION_PREVIEW_LENGTH;
  if (!isTruncatable || isExpanded) return { text: description, isTruncatable };

  const preview = description.slice(0, DESCRIPTION_PREVIEW_LENGTH).trimEnd();
  return { text: `${preview}${ELLIPSIS}`, isTruncatable };
}
