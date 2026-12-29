export const REDACTED = "[redacted]";

export const MIN_ALPHANUMERIC_IDENTIFIER_LENGTH = 25;
export const MIN_BASE64URL_IDENTIFIER_LENGTH = 40;

const DIGIT = /\d/;
const LETTER = /[A-Za-z]/;
const LOWERCASE = /[a-z]/;
const UPPERCASE = /[A-Z]/;

export const isAlphanumericIdentifier = (run: string): boolean =>
  run.length >= MIN_ALPHANUMERIC_IDENTIFIER_LENGTH && DIGIT.test(run) && LETTER.test(run);

export const isBase64UrlIdentifier = (run: string): boolean =>
  run.length >= MIN_BASE64URL_IDENTIFIER_LENGTH &&
  DIGIT.test(run) &&
  LOWERCASE.test(run) &&
  UPPERCASE.test(run);
