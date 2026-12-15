const WATCHED_ATTRIBUTES = ["class", "style", "data-theme"];

export function watchColorSchemeChanges(scope: Element, onChange: () => void): () => void {
  const themeAttributesObserver = new MutationObserver(onChange);
  for (
    let themedElement: Element | null = scope;
    themedElement;
    themedElement = themedElement.parentElement
  ) {
    themeAttributesObserver.observe(themedElement, {
      attributes: true,
      attributeFilter: WATCHED_ATTRIBUTES,
    });
  }
  const systemColorSchemeQuery =
    typeof window.matchMedia === "function"
      ? window.matchMedia("(prefers-color-scheme: dark)")
      : undefined;
  systemColorSchemeQuery?.addEventListener("change", onChange);

  return () => {
    themeAttributesObserver.disconnect();
    systemColorSchemeQuery?.removeEventListener("change", onChange);
  };
}
