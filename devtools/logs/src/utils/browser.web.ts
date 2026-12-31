/** Desktop shows DevTools in a second window, whose document alone has the focus a copy needs. */
export async function copyText(text: string, { ownerDocument }: Element): Promise<boolean> {
  try {
    await ownerDocument.defaultView?.navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

export function downloadText(fileName: string, text: string): void {
  const url = URL.createObjectURL(new Blob([text], { type: "text/plain" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
