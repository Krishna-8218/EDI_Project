import prisma from '../lib/prisma';
import { Prisma, RfidScanStatus } from '@prisma/client';
import { AppError } from '../middleware/error.middleware';
import { AuditService } from './audit.service';
import { normalizeRfidUid } from '../utils/rfid';

const DUPLICATE_SCAN_COOLDOWN_MS = 5000;

const assetWithCustodyInclude = {
  assignments: {
    where: { status: 'ACTIVE' as const },
    include: {
      user: {
        select: {
          id: true,
          name: true,
          email: true,
          department: true,
        },
      },
    },
  },
} satisfies Prisma.AssetInclude;

export class RfidService {
  /**
   * Records a physical RFID tag scan from a registered reader (e.g. Raspberry Pi + MFRC522).
   * Enforces a 5-second cooldown per (rfidUid, readerId) to prevent duplicate log flooding.
   */
  static async recordScan(data: {
    rfidUid: string;
    readerId: string;
    location?: string;
    notes?: string;
  }) {
    const rfidUid = normalizeRfidUid(data.rfidUid);
    const readerId = data.readerId.trim();
    const cooldownStart = new Date(Date.now() - DUPLICATE_SCAN_COOLDOWN_MS);

    const recentScan = await prisma.rfidScanLog.findFirst({
      where: {
        rfidUid,
        readerId,
        scannedAt: { gte: cooldownStart },
      },
      orderBy: { scannedAt: 'desc' },
    });

    const asset = await prisma.asset.findUnique({
      where: { rfidUid },
      include: assetWithCustodyInclude,
    });

    if (recentScan) {
      return {
        matched: Boolean(asset),
        duplicateIgnored: true,
        cooldownSeconds: DUPLICATE_SCAN_COOLDOWN_MS / 1000,
        scan: recentScan,
        asset,
      };
    }

    const scanResult = asset
      ? RfidScanStatus.MATCHED
      : RfidScanStatus.UNREGISTERED;

    const scan = await prisma.rfidScanLog.create({
      data: {
        rfidUid,
        assetId: asset?.id ?? null,
        userId: null,
        readerId,
        location: data.location || asset?.location || null,
        scanResult,
        notes: data.notes || null,
      },
      include: {
        asset: {
          select: {
            id: true,
            assetTag: true,
            name: true,
            category: true,
            status: true,
            location: true,
            rfidUid: true,
          },
        },
      },
    });

    await AuditService.log({
      userId: null,
      action: asset ? 'ASSET_RFID_SCANNED' : 'ASSET_RFID_UNREGISTERED_SCAN',
      entity: 'Asset',
      entityId: asset?.id ?? scan.id,
      description: asset
        ? `RFID UID ${rfidUid} scanned by reader ${readerId}${
            scan.location ? ` at ${scan.location}` : ''
          } — matched asset ${asset.name} (${asset.assetTag})`
        : `Unregistered RFID UID ${rfidUid} scanned by reader ${readerId}${
            scan.location ? ` at ${scan.location}` : ''
          }`,
    });

    return {
      matched: Boolean(asset),
      duplicateIgnored: false,
      cooldownSeconds: DUPLICATE_SCAN_COOLDOWN_MS / 1000,
      scan,
      asset,
    };
  }

  /**
   * Lists RFID scan history with pagination and filtering.
   */
  static async getScans(query: {
    page?: number;
    limit?: number;
    rfidUid?: string;
    assetId?: string;
    readerId?: string;
    scanResult?: RfidScanStatus;
    search?: string;
  }) {
    const page = query.page || 1;
    const limit = query.limit || 20;
    const skip = (page - 1) * limit;

    const where: Prisma.RfidScanLogWhereInput = {};

    if (query.rfidUid) {
      where.rfidUid = { contains: normalizeRfidUid(query.rfidUid), mode: 'insensitive' };
    }
    if (query.assetId) {
      where.assetId = query.assetId;
    }
    if (query.readerId) {
      where.readerId = { contains: query.readerId, mode: 'insensitive' };
    }
    if (query.scanResult) {
      where.scanResult = query.scanResult;
    }
    if (query.search) {
      where.OR = [
        { rfidUid: { contains: query.search, mode: 'insensitive' } },
        { readerId: { contains: query.search, mode: 'insensitive' } },
        { location: { contains: query.search, mode: 'insensitive' } },
        { asset: { name: { contains: query.search, mode: 'insensitive' } } },
        { asset: { assetTag: { contains: query.search, mode: 'insensitive' } } },
      ];
    }

    const [scans, total] = await Promise.all([
      prisma.rfidScanLog.findMany({
        where,
        skip,
        take: limit,
        orderBy: { scannedAt: 'desc' },
        include: {
          asset: {
            select: {
              id: true,
              assetTag: true,
              name: true,
              category: true,
              status: true,
              location: true,
              rfidUid: true,
            },
          },
          user: {
            select: {
              id: true,
              name: true,
              email: true,
              role: true,
            },
          },
        },
      }),
      prisma.rfidScanLog.count({ where }),
    ]);

    return {
      scans,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * Returns the most recent unregistered scan whose UID is still unbound to any asset.
   */
  static async getLatestUnregisteredScan(query?: { readerId?: string }) {
    const where: Prisma.RfidScanLogWhereInput = {
      scanResult: RfidScanStatus.UNREGISTERED,
      assetId: null,
      ...(query?.readerId && { readerId: query.readerId }),
    };

    const candidates = await prisma.rfidScanLog.findMany({
      where,
      orderBy: { scannedAt: 'desc' },
      take: 10,
    });

    if (candidates.length === 0) {
      return null;
    }

    const boundAssets = await prisma.asset.findMany({
      where: {
        rfidUid: { in: Array.from(new Set(candidates.map((c) => c.rfidUid))) },
      },
      select: { rfidUid: true },
    });
    const boundUids = new Set(boundAssets.map((a) => a.rfidUid).filter(Boolean));

    return candidates.find((c) => !boundUids.has(c.rfidUid)) || null;
  }

  /**
   * Looks up a single asset by its normalized RFID UID.
   */
  static async lookupAssetByUid(rawUid: string) {
    const rfidUid = normalizeRfidUid(rawUid);

    const asset = await prisma.asset.findUnique({
      where: { rfidUid },
      include: {
        ...assetWithCustodyInclude,
        rfidScans: {
          orderBy: { scannedAt: 'desc' },
          take: 10,
        },
        _count: {
          select: {
            assignments: true,
            maintenances: true,
            reports: true,
            rfidScans: true,
          },
        },
      },
    });

    if (!asset) {
      throw new AppError(`No asset found with RFID UID '${rfidUid}'`, 404);
    }

    return asset;
  }
}
