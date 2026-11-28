import { z } from 'zod';
import {
  SoftwareCategory,
  VersionCheckStatus,
  VersionCheckSource,
  LicenseType,
  LicenseStatus,
} from '@prisma/client';

const optionalString = z
  .string()
  .optional()
  .nullable()
  .transform((val) => (val && val.trim() !== '' ? val.trim() : undefined));

const optionalDateString = z
  .string()
  .optional()
  .nullable()
  .transform((val) => (val && val.trim() !== '' ? val.trim() : undefined))
  .refine(
    (val) => {
      if (!val) return true;
      return !isNaN(Date.parse(val));
    },
    { message: 'Must be a valid date string (e.g. YYYY-MM-DD or ISO)' }
  );

const optionalNumber = z
  .union([z.number(), z.string()])
  .optional()
  .nullable()
  .transform((val) => {
    if (val === undefined || val === null || val === '') return undefined;
    const num = Number(val);
    return isNaN(num) ? undefined : num;
  });

// -----------------------------------------------------------------------------
// Software Product Schemas
// -----------------------------------------------------------------------------
export const createSoftwareProductSchema = z.object({
  body: z.object({
    name: z.string().min(2, 'Product name is required'),
    publisher: z.string().min(2, 'Publisher is required'),
    category: z.nativeEnum(SoftwareCategory),
    description: optionalString,
    websiteUrl: optionalString,
    versionCheckSource: z.nativeEnum(VersionCheckSource).optional().default(VersionCheckSource.NONE),
    versionCheckIdentifier: optionalString,
    currentLatestVersion: optionalString,
    latestSecurityAdvisory: optionalString,
    supportedPlatforms: optionalString,
    licenseModel: optionalString,
  }),
});

export const updateSoftwareProductSchema = z.object({
  params: z.object({
    id: z.string().uuid('Invalid product ID format'),
  }),
  body: z.object({
    name: z.string().min(2).optional(),
    publisher: z.string().min(2).optional(),
    category: z.nativeEnum(SoftwareCategory).optional(),
    description: optionalString,
    websiteUrl: optionalString,
    versionCheckSource: z.nativeEnum(VersionCheckSource).optional(),
    versionCheckIdentifier: optionalString,
    currentLatestVersion: optionalString,
    latestSecurityAdvisory: optionalString,
    supportedPlatforms: optionalString,
    licenseModel: optionalString,
  }),
});

// -----------------------------------------------------------------------------
// Software Installation Schemas
// -----------------------------------------------------------------------------
export const createSoftwareInstallationSchema = z.object({
  body: z.object({
    softwareProductId: z.string().uuid('Software product ID is required'),
    assetId: z.string().uuid().optional().nullable(),
    assignedUserId: z.string().uuid().optional().nullable(),
    installedVersion: z.string().min(1, 'Installed version is required'),
    platform: z.string().min(2, 'Platform / OS environment is required'),
    installationPath: optionalString,
    installationDate: optionalDateString,
    notes: optionalString,
    licenseId: z.string().uuid().optional().nullable(),
  }),
});

export const updateSoftwareInstallationSchema = z.object({
  params: z.object({
    id: z.string().uuid('Invalid installation ID format'),
  }),
  body: z.object({
    assetId: z.string().uuid().optional().nullable(),
    assignedUserId: z.string().uuid().optional().nullable(),
    installedVersion: z.string().min(1).optional(),
    platform: z.string().min(2).optional(),
    installationPath: optionalString,
    installationDate: optionalDateString,
    notes: optionalString,
    licenseId: z.string().uuid().optional().nullable(),
  }),
});

// -----------------------------------------------------------------------------
// Software License Schemas
// -----------------------------------------------------------------------------
export const createSoftwareLicenseSchema = z.object({
  body: z.object({
    softwareProductId: z.string().uuid('Software product ID is required'),
    licenseName: z.string().min(2, 'License name is required'),
    licenseKeyIdentifier: optionalString,
    licenseType: z.nativeEnum(LicenseType).optional().default(LicenseType.SUBSCRIPTION),
    vendor: z.string().min(2, 'Vendor is required'),
    totalSeats: z.coerce.number().int().min(1, 'Total seats must be at least 1'),
    cost: optionalNumber,
    renewalCost: optionalNumber,
    purchaseDate: optionalDateString,
    expiryDate: optionalDateString,
    renewalDate: optionalDateString,
    status: z.nativeEnum(LicenseStatus).optional().default(LicenseStatus.ACTIVE),
    notes: optionalString,
  }),
});

export const updateSoftwareLicenseSchema = z.object({
  params: z.object({
    id: z.string().uuid('Invalid license ID format'),
  }),
  body: z.object({
    softwareProductId: z.string().uuid().optional(),
    licenseName: z.string().min(2).optional(),
    licenseKeyIdentifier: optionalString,
    licenseType: z.nativeEnum(LicenseType).optional(),
    vendor: z.string().min(2).optional(),
    totalSeats: z.coerce.number().int().min(1).optional(),
    cost: optionalNumber,
    renewalCost: optionalNumber,
    purchaseDate: optionalDateString,
    expiryDate: optionalDateString,
    renewalDate: optionalDateString,
    status: z.nativeEnum(LicenseStatus).optional(),
    notes: optionalString,
  }),
});

// -----------------------------------------------------------------------------
// License Allocation Schemas
// -----------------------------------------------------------------------------
export const allocateLicenseSeatSchema = z.object({
  params: z.object({
    id: z.string().uuid('Invalid license ID format'),
  }),
  body: z.object({
    installationId: z.string().uuid().optional().nullable(),
    userId: z.string().uuid().optional().nullable(),
    notes: optionalString,
  }),
});

export const softwareQuerySchema = z.object({
  query: z.object({
    page: z.string().optional().transform((val) => (val ? parseInt(val, 10) : 1)),
    limit: z.string().optional().transform((val) => (val ? parseInt(val, 10) : 10)),
    search: z.string().optional(),
    category: z.nativeEnum(SoftwareCategory).optional(),
    status: z.nativeEnum(VersionCheckStatus).optional(),
    sortBy: z.string().optional().default('createdAt'),
    sortOrder: z.enum(['asc', 'desc']).optional().default('desc'),
  }),
});

