import { z } from 'zod';
import { RfidScanStatus } from '@prisma/client';
import { normalizeRfidUid, requiredRfidUidSchema } from '../utils/rfid';

const optionalTrimmedString = z
  .string()
  .optional()
  .nullable()
  .transform((val) => {
    if (val === undefined || val === null) return undefined;
    const trimmed = val.trim();
    return trimmed === '' ? undefined : trimmed;
  });

export const rfidScanSchema = z.object({
  body: z.object({
    rfidUid: requiredRfidUidSchema,
    readerId: z
      .string({ required_error: 'readerId is required' })
      .trim()
      .min(1, 'readerId is required')
      .max(100, 'readerId must be at most 100 characters'),
    location: optionalTrimmedString,
    notes: optionalTrimmedString,
  }),
});

export const getRfidScansQuerySchema = z.object({
  query: z.object({
    page: z
      .string()
      .optional()
      .transform((val) => {
        const num = val ? parseInt(val, 10) : 1;
        return Number.isNaN(num) || num < 1 ? 1 : num;
      }),
    limit: z
      .string()
      .optional()
      .transform((val) => {
        const num = val ? parseInt(val, 10) : 20;
        if (Number.isNaN(num) || num < 1) return 20;
        return Math.min(num, 100);
      }),
    rfidUid: z
      .string()
      .optional()
      .transform((val) => (val && val.trim() ? normalizeRfidUid(val) : undefined)),
    assetId: z.string().uuid('Invalid asset ID format').optional(),
    readerId: z.string().trim().optional(),
    scanResult: z.nativeEnum(RfidScanStatus).optional(),
    search: z.string().trim().optional(),
  }),
});

export const getLatestUnregisteredQuerySchema = z.object({
  query: z.object({
    readerId: z.string().trim().optional(),
  }),
});

export const rfidLookupParamSchema = z.object({
  params: z.object({
    uid: requiredRfidUidSchema,
  }),
});
