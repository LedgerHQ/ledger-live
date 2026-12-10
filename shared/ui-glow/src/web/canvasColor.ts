export type Rgb = readonly [number, number, number];

const BLACK: Rgb = [0, 0, 0];

function parseHexColor(color: string): Rgb | null {
  const hexDigits = /^#([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i.exec(color.trim())?.[1];
  if (!hexDigits) return null;
  const sixDigits =
    hexDigits.length === 3 ? [...hexDigits].map(digit => digit + digit).join("") : hexDigits;
  const channelAt = (index: number) =>
    Number.parseInt(sixDigits.slice(index * 2, index * 2 + 2), 16) / 255;
  return [channelAt(0), channelAt(1), channelAt(2)];
}

function askTheBrowserForColor(color: string, scope: Element): Rgb | null {
  const probe = document.createElement("span");
  probe.style.color = color;
  const isValidCssColor = probe.style.color !== "";
  if (!isValidCssColor) return null;

  probe.style.display = "none";
  scope.appendChild(probe);
  const computedColor = getComputedStyle(probe).color;
  probe.remove();

  const painter = document.createElement("canvas").getContext("2d");
  if (!painter) return null;
  painter.fillStyle = computedColor;
  painter.fillRect(0, 0, 1, 1);
  const [red, green, blue] = painter.getImageData(0, 0, 1, 1).data;
  return [red / 255, green / 255, blue / 255];
}

export function parseCssColorToRgb(color: string, scope: Element = document.body): Rgb {
  return parseHexColor(color) ?? askTheBrowserForColor(color, scope) ?? BLACK;
}
