export type ClipboardPort = Readonly<{ writeText: (text: string) => Promise<void> }>;

const readNavigatorClipboard = (): ClipboardPort | undefined => navigator.clipboard;

export async function writeClipboard(
  text: string,
  clipboard: ClipboardPort | undefined = readNavigatorClipboard(),
): Promise<boolean> {
  if (!clipboard) return false;
  try {
    await clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}
