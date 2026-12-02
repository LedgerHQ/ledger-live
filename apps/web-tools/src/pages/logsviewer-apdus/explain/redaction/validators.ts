import { z } from "zod";

const VERSION = /^\d{1,3}(?:\.\d{1,3}){0,2}$/;
const HW_VERSION = /^[0-9A-Fa-f]{2,8}$/;
const ERROR_CODE = /^[0-9A-Fa-f]{4}$/;
const PRINTABLE_ASCII = /^[\x20-\x7E]+$/;
const MARKUP = /[<>&]/;
const MAX_LITERAL_LENGTH = 80;
const UINT32_MAX = 0xffffffff;

export const isVersion = (value: string): boolean => VERSION.test(value);

export const isHwVersion = (value: string): boolean => HW_VERSION.test(value);

export const isErrorCode = (value: string): boolean => ERROR_CODE.test(value);

export const isPromptSafeLiteral = (value: string): boolean =>
  value.length <= MAX_LITERAL_LENGTH && PRINTABLE_ASCII.test(value) && !MARKUP.test(value);

export const isBoundedInt = (value: unknown, min: number, max: number): value is number =>
  typeof value === "number" && Number.isInteger(value) && value >= min && value <= max;

export const flagLeaf = z.boolean();

export const uint32Leaf = z.number().int().min(0).max(UINT32_MAX);

export const optionalUint32Leaf = uint32Leaf.nullish();

export const byteIntLeaf = z.number().int().min(0).max(255);

export const textLeaf = z.string().max(256);
