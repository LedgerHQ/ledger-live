const NUMBER_TOKEN = /-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?/y;
const INTEGER_TOKEN = /^-?\d+$/;

function endOfString(text: string, openingQuote: number): number {
  let index = openingQuote + 1;
  while (index < text.length && text[index] !== '"') {
    index += text[index] === "\\" ? 2 : 1;
  }
  return index + 1;
}

function isUnsafeInteger(token: string): boolean {
  return INTEGER_TOKEN.test(token) && !Number.isSafeInteger(Number(token));
}

export function parseJsonKeepingLargeIntegers(text: string): unknown {
  let exactText = "";
  let index = 0;
  while (index < text.length) {
    const character = text[index];
    if (character === '"') {
      const end = endOfString(text, index);
      exactText += text.slice(index, end);
      index = end;
      continue;
    }
    NUMBER_TOKEN.lastIndex = index;
    const number = NUMBER_TOKEN.exec(text)?.[0];
    if (number) {
      exactText += isUnsafeInteger(number) ? `"${number}"` : number;
      index += number.length;
      continue;
    }
    exactText += character;
    index += 1;
  }
  return JSON.parse(exactText);
}
