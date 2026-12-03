import { z } from 'zod';

const RFID_UID_REGEX = /^[A-Z0-9]{4,64}$/;

/**
 * Normalizes an RFID UID by trimming whitespace, stripping common separators
 * (spaces, colons, hyphens), and converting hex characters to uppercase.
 */
export function normalizeRfidUid(raw: string): string {
  return raw.trim().replace(/[\s:-]+/g, '').toUpperCase();
}

export function isValidRfidUid(normalizedUid: string): boolean {
  return RFID_UID_REGEX.test(normalizedUid);
}

/**
 * Zod schema for required RFID UID inputs (e.g., scan payloads and lookup params).
 */
export const requiredRfidUidSchema = z
  .string({ required_error: 'RFID UID is required' })
  .transform((val) => normalizeRfidUid(val))
  .refine((val) => isValidRfidUid(val), {
    message: 'RFID UID must be 4-64 alphanumeric characters (hex or decimal UID)',
  });

/**
 * Zod schema for asset creation: empty/null/undefined becomes undefined (stored as null).
 */
export const optionalRfidUidCreateSchema = z
  .string()
  .optional()
  .nullable()
  .transform((val) => {
    if (val === undefined || val === null) return undefined;
    const normalized = normalizeRfidUid(val);
    return normalized === '' ? undefined : normalized;
  })
  .refine((val) => val === undefined || isValidRfidUid(val), {
    message: 'RFID UID must be 4-64 alphanumeric characters (hex or decimal UID)',
  });

/**
 * Zod schema for asset updates:
 * - undefined (omitted): leaves existing rfidUid unchanged
 * - null or empty string: explicitly clears existing rfidUid to null
 * - non-empty string: normalizes and validates UID
 */
export const optionalRfidUidUpdateSchema = z
  .union([z.string(), z.null()])
  .optional()
  .transform((val) => {
    if (val === undefined) return undefined;
    if (val === null) return null;
    const normalized = normalizeRfidUid(val);
    return normalized === '' ? null : normalized;
  })
  .refine((val) => val === undefined || val === null || isValidRfidUid(val), {
    message: 'RFID UID must be 4-64 alphanumeric characters (hex or decimal UID)',
  });
