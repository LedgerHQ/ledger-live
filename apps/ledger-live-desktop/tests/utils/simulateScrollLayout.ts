export function simulateScrollLayout(
  container: Element,
  scrollLeft: number,
  clientWidth: number,
  scrollWidth: number,
) {
  Object.defineProperty(container, "scrollLeft", {
    value: scrollLeft,
    writable: true,
    configurable: true,
  });
  Object.defineProperty(container, "clientWidth", { value: clientWidth, configurable: true });
  Object.defineProperty(container, "scrollWidth", { value: scrollWidth, configurable: true });
  container.dispatchEvent(new Event("scroll"));
}
