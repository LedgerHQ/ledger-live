export type AssetDetailAboutContent = Readonly<{
  /** False until the section knows what it shows: no asset id, loading, or flag off. */
  isLoaded: boolean;
  hasDescription: boolean;
  hasLinks: boolean;
}>;

export type AssetDetailAboutProps = Readonly<{
  ledgerId?: string;
  /** Called when the content changes; keep it stable. */
  onContentChange?: (content: AssetDetailAboutContent) => void;
}>;
