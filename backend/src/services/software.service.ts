import prisma from '../lib/prisma';
import {
  SoftwareCategory,
  VersionCheckStatus,
  VersionCheckSource,
  LicenseType,
  LicenseStatus,
  Prisma,
} from '@prisma/client';
import { AppError } from '../middleware/error.middleware';
import { AuditService } from './audit.service';
import { VersionCheckerService } from './versionChecker.service';

export class SoftwareService {
  // ===========================================================================
  // SOFTWARE PRODUCTS
  // ===========================================================================

  static async getAllProducts(query: {
    page?: number;
    limit?: number;
    search?: string;
    category?: SoftwareCategory;
    status?: VersionCheckStatus;
    sortBy?: string;
    sortOrder?: 'asc' | 'desc';
  }) {
    const page = Math.max(1, parseInt(String(query.page || 1), 10) || 1);
    const limit = Math.max(1, parseInt(String(query.limit || 10), 10) || 10);
    const skip = (page - 1) * limit;

    const where: Prisma.SoftwareProductWhereInput = {};

    if (query.search) {
      where.OR = [
        { name: { contains: query.search, mode: 'insensitive' } },
        { publisher: { contains: query.search, mode: 'insensitive' } },
        { description: { contains: query.search, mode: 'insensitive' } },
      ];
    }

    if (query.category) {
      where.category = query.category;
    }

    if (query.status) {
      where.checkStatus = query.status;
    }

    const orderBy: Prisma.SoftwareProductOrderByWithRelationInput = {
      [query.sortBy || 'name']: query.sortOrder || 'asc',
    };

    const [products, total] = await Promise.all([
      prisma.softwareProduct.findMany({
        where,
        skip,
        take: limit,
        orderBy,
        include: {
          _count: {
            select: {
              installations: true,
              licenses: true,
            },
          },
        },
      }),
      prisma.softwareProduct.count({ where }),
    ]);

    return {
      products,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  static async getProductById(id: string) {
    const product = await prisma.softwareProduct.findUnique({
      where: { id },
      include: {
        installations: {
          include: {
            asset: {
              select: {
                id: true,
                assetTag: true,
                name: true,
                category: true,
                location: true,
                status: true,
              },
            },
            assignedUser: {
              select: {
                id: true,
                name: true,
                email: true,
                department: true,
              },
            },
            licenseAllocation: {
              include: {
                license: true,
              },
            },
          },
        },
        licenses: {
          include: {
            allocations: {
              include: {
                installation: true,
                user: {
                  select: {
                    id: true,
                    name: true,
                    email: true,
                  },
                },
              },
            },
          },
        },
        checkHistory: {
          take: 20,
          orderBy: { checkedAt: 'desc' },
        },
      },
    });

    if (!product) {
      throw new AppError('Software product not found', 404);
    }

    return product;
  }

  static async createProduct(
    data: {
      name: string;
      publisher: string;
      category: SoftwareCategory;
      description?: string;
      websiteUrl?: string;
      versionCheckSource?: VersionCheckSource;
      versionCheckIdentifier?: string;
      currentLatestVersion?: string;
      latestSecurityAdvisory?: string;
      supportedPlatforms?: string;
      licenseModel?: string;
    },
    userId?: string
  ) {
    const existing = await prisma.softwareProduct.findUnique({
      where: { name: data.name },
    });
    if (existing) {
      throw new AppError(`A software product named '${data.name}' already exists`, 409);
    }

    const product = await prisma.softwareProduct.create({
      data: {
        name: data.name,
        publisher: data.publisher,
        category: data.category,
        description: data.description,
        websiteUrl: data.websiteUrl,
        versionCheckSource: data.versionCheckSource || VersionCheckSource.NONE,
        versionCheckIdentifier: data.versionCheckIdentifier,
        currentLatestVersion: data.currentLatestVersion,
        latestSecurityAdvisory: data.latestSecurityAdvisory,
        supportedPlatforms: data.supportedPlatforms,
        licenseModel: data.licenseModel,
        checkStatus: VersionCheckStatus.NOT_CHECKED,
      },
    });

    await AuditService.log({
      userId,
      action: 'SOFTWARE_PRODUCT_CREATED',
      entity: 'SoftwareProduct',
      entityId: product.id,
      description: `Registered software product '${product.name}' (${product.category}) by ${product.publisher}`,
    });

    return product;
  }

  static async updateProduct(
    id: string,
    data: {
      name?: string;
      publisher?: string;
      category?: SoftwareCategory;
      description?: string;
      websiteUrl?: string;
      versionCheckSource?: VersionCheckSource;
      versionCheckIdentifier?: string;
      currentLatestVersion?: string;
      latestSecurityAdvisory?: string;
      supportedPlatforms?: string;
      licenseModel?: string;
    },
    userId?: string
  ) {
    const existing = await prisma.softwareProduct.findUnique({ where: { id } });
    if (!existing) {
      throw new AppError('Software product not found', 404);
    }

    if (data.name && data.name !== existing.name) {
      const duplicate = await prisma.softwareProduct.findUnique({ where: { name: data.name } });
      if (duplicate) {
        throw new AppError(`A software product named '${data.name}' already exists`, 409);
      }
    }

    const updated = await prisma.softwareProduct.update({
      where: { id },
      data,
    });

    await AuditService.log({
      userId,
      action: 'SOFTWARE_PRODUCT_UPDATED',
      entity: 'SoftwareProduct',
      entityId: updated.id,
      description: `Updated software product '${updated.name}'`,
    });

    return updated;
  }

  static async deleteProduct(id: string, userId?: string) {
    const product = await prisma.softwareProduct.findUnique({
      where: { id },
      include: {
        _count: {
          select: { installations: true },
        },
      },
    });

    if (!product) {
      throw new AppError('Software product not found', 404);
    }

    await prisma.softwareProduct.delete({ where: { id } });

    await AuditService.log({
      userId,
      action: 'SOFTWARE_PRODUCT_DELETED',
      entity: 'SoftwareProduct',
      entityId: id,
      description: `Deleted software product '${product.name}' with ${product._count.installations} installations removed.`,
    });

    return { message: `Software product '${product.name}' deleted successfully.` };
  }

  // ===========================================================================
  // VERSION CHECK EXECUTION & HISTORY
  // ===========================================================================

  static async checkForUpdates(productId: string, userId?: string) {
    const product = await prisma.softwareProduct.findUnique({
      where: { id: productId },
      include: { installations: true },
    });

    if (!product) {
      throw new AppError('Software product not found', 404);
    }

    // Run adapter check
    const checkResult = await VersionCheckerService.queryLatestVersion(
      product.versionCheckSource,
      product.versionCheckIdentifier
    );

    // Save check history entry
    await prisma.softwareVersionCheckHistory.create({
      data: {
        softwareProductId: product.id,
        status: checkResult.status,
        latestVersionFound: checkResult.latestVersion || product.currentLatestVersion,
        releaseUrl: checkResult.releaseUrl,
        releaseNotes: checkResult.releaseNotes,
        isSecurityUpdate: checkResult.isSecurityUpdate,
        securityAdvisories: checkResult.securityAdvisories ?? Prisma.DbNull,
        rawResponse: checkResult.rawResponse ?? Prisma.DbNull,
        errorDetails: checkResult.errorDetails,
      },
    });

    // Determine overall product update status
    let productStatus = checkResult.status;
    let resolvedLatestVersion = checkResult.latestVersion || product.currentLatestVersion;

    if (checkResult.status !== VersionCheckStatus.CHECK_FAILED && checkResult.status !== VersionCheckStatus.SOURCE_UNSUPPORTED) {
      // Evaluate against all registered installations
      let hasUrgentSecurity = false;
      let hasUpdateAvailable = false;
      let hasCompatibilityReview = false;

      for (const inst of product.installations) {
        const instStatus = VersionCheckerService.determineInstallationStatus(
          inst.installedVersion,
          resolvedLatestVersion,
          checkResult.isSecurityUpdate,
          checkResult.status
        );

        if (instStatus === VersionCheckStatus.SECURITY_UPDATE_URGENT) hasUrgentSecurity = true;
        if (instStatus === VersionCheckStatus.UPDATE_AVAILABLE) hasUpdateAvailable = true;
        if (instStatus === VersionCheckStatus.COMPATIBILITY_REVIEW) hasCompatibilityReview = true;

        // Update installation status in DB
        await prisma.softwareInstallation.update({
          where: { id: inst.id },
          data: {
            status: instStatus,
            lastSuccessfulCheckAt: new Date(),
            latestCheckOutcome: checkResult.errorDetails || `Latest version v${resolvedLatestVersion} verified`,
          },
        });
      }

      if (hasUrgentSecurity) {
        productStatus = VersionCheckStatus.SECURITY_UPDATE_URGENT;
      } else if (hasCompatibilityReview) {
        productStatus = VersionCheckStatus.COMPATIBILITY_REVIEW;
      } else if (hasUpdateAvailable) {
        productStatus = VersionCheckStatus.UPDATE_AVAILABLE;
      } else {
        productStatus = VersionCheckStatus.UP_TO_DATE;
      }
    }

    const updatedProduct = await prisma.softwareProduct.update({
      where: { id: product.id },
      data: {
        currentLatestVersion: resolvedLatestVersion,
        currentReleaseDate: checkResult.releaseDate || product.currentReleaseDate,
        latestSecurityAdvisory: checkResult.isSecurityUpdate
          ? checkResult.releaseNotes?.slice(0, 500)
          : product.latestSecurityAdvisory,
        lastCheckedAt: new Date(),
        checkStatus: productStatus,
        checkMessage: checkResult.errorDetails || (checkResult.isSecurityUpdate ? 'Urgent security advisory identified in latest vendor release' : 'Latest version verified successfully'),
      },
      include: {
        installations: true,
        checkHistory: { take: 5, orderBy: { checkedAt: 'desc' } },
      },
    });

    await AuditService.log({
      userId,
      action: 'SOFTWARE_VERSION_CHECKED',
      entity: 'SoftwareProduct',
      entityId: product.id,
      description: `Ran version check for '${product.name}': Result is ${productStatus} (Latest: ${resolvedLatestVersion || 'N/A'})`,
    });

    return updatedProduct;
  }

  static async checkAllUpdates(userId?: string) {
    const products = await prisma.softwareProduct.findMany({
      where: {
        versionCheckSource: { not: VersionCheckSource.NONE },
      },
    });

    const results = [];
    for (const prod of products) {
      try {
        const res = await this.checkForUpdates(prod.id, userId);
        results.push({ id: prod.id, name: prod.name, status: res.checkStatus, version: res.currentLatestVersion });
      } catch (err: any) {
        results.push({ id: prod.id, name: prod.name, status: VersionCheckStatus.CHECK_FAILED, error: err.message });
      }
    }

    return results;
  }

  // ===========================================================================
  // SOFTWARE INSTALLATIONS
  // ===========================================================================

  static async getAllInstallations(query: {
    page?: number;
    limit?: number;
    search?: string;
    productId?: string;
    assetId?: string;
    userId?: string;
    status?: VersionCheckStatus;
  }) {
    const page = Math.max(1, parseInt(String(query.page || 1), 10) || 1);
    const limit = Math.max(1, parseInt(String(query.limit || 15), 10) || 15);
    const skip = (page - 1) * limit;

    const where: Prisma.SoftwareInstallationWhereInput = {};

    if (query.productId) where.softwareProductId = query.productId;
    if (query.assetId) where.assetId = query.assetId;
    if (query.userId) where.assignedUserId = query.userId;
    if (query.status) where.status = query.status;

    if (query.search) {
      where.OR = [
        { product: { name: { contains: query.search, mode: 'insensitive' } } },
        { platform: { contains: query.search, mode: 'insensitive' } },
        { installedVersion: { contains: query.search, mode: 'insensitive' } },
        { asset: { assetTag: { contains: query.search, mode: 'insensitive' } } },
        { asset: { name: { contains: query.search, mode: 'insensitive' } } },
      ];
    }

    const [installations, total] = await Promise.all([
      prisma.softwareInstallation.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          product: {
            select: {
              id: true,
              name: true,
              publisher: true,
              category: true,
              currentLatestVersion: true,
              checkStatus: true,
            },
          },
          asset: {
            select: {
              id: true,
              assetTag: true,
              name: true,
              category: true,
              location: true,
              status: true,
            },
          },
          assignedUser: {
            select: {
              id: true,
              name: true,
              email: true,
              department: true,
            },
          },
          licenseAllocation: {
            include: {
              license: true,
            },
          },
        },
      }),
      prisma.softwareInstallation.count({ where }),
    ]);

    return {
      installations,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  static async createInstallation(
    data: {
      softwareProductId: string;
      assetId?: string | null;
      assignedUserId?: string | null;
      installedVersion: string;
      platform: string;
      installationPath?: string | null;
      installationDate?: string | null;
      notes?: string | null;
      licenseId?: string | null;
    },
    userId?: string
  ) {
    const product = await prisma.softwareProduct.findUnique({
      where: { id: data.softwareProductId },
    });
    if (!product) {
      throw new AppError('Software product not found', 404);
    }

    if (data.assetId) {
      const asset = await prisma.asset.findUnique({ where: { id: data.assetId } });
      if (!asset) throw new AppError('Target hardware asset not found', 404);
    }

    if (data.assignedUserId) {
      const user = await prisma.user.findUnique({ where: { id: data.assignedUserId } });
      if (!user) throw new AppError('Target user not found', 404);
    }

    // Determine initial status based on product's known latest version
    const initialStatus = VersionCheckerService.determineInstallationStatus(
      data.installedVersion,
      product.currentLatestVersion,
      product.checkStatus === VersionCheckStatus.SECURITY_UPDATE_URGENT,
      product.checkStatus
    );

    const installation = await prisma.softwareInstallation.create({
      data: {
        softwareProductId: data.softwareProductId,
        assetId: data.assetId || null,
        assignedUserId: data.assignedUserId || null,
        installedVersion: data.installedVersion,
        platform: data.platform,
        installationPath: data.installationPath || null,
        installationDate: data.installationDate ? new Date(data.installationDate) : null,
        notes: data.notes || null,
        status: initialStatus,
      },
      include: {
        product: true,
        asset: true,
        assignedUser: true,
      },
    });

    // If licenseId provided, allocate a seat
    if (data.licenseId) {
      await this.allocateLicenseSeat(
        data.licenseId,
        {
          installationId: installation.id,
          userId: data.assignedUserId || undefined,
          notes: 'Auto-allocated during software installation registration',
        },
        userId
      );
    }

    await AuditService.log({
      userId,
      action: 'SOFTWARE_INSTALLATION_REGISTERED',
      entity: 'SoftwareInstallation',
      entityId: installation.id,
      description: `Registered installation of ${product.name} (v${data.installedVersion}) on ${installation.asset?.assetTag || 'Device'} (${installation.platform})`,
    });

    return installation;
  }

  static async updateInstallation(
    id: string,
    data: {
      assetId?: string | null;
      assignedUserId?: string | null;
      installedVersion?: string;
      platform?: string;
      installationPath?: string | null;
      installationDate?: string | null;
      notes?: string | null;
      licenseId?: string | null;
    },
    userId?: string
  ) {
    const existing = await prisma.softwareInstallation.findUnique({
      where: { id },
      include: { product: true },
    });
    if (!existing) {
      throw new AppError('Software installation record not found', 404);
    }

    let status = existing.status;
    if (data.installedVersion && data.installedVersion !== existing.installedVersion) {
      status = VersionCheckerService.determineInstallationStatus(
        data.installedVersion,
        existing.product.currentLatestVersion,
        existing.product.checkStatus === VersionCheckStatus.SECURITY_UPDATE_URGENT,
        existing.product.checkStatus
      );
    }

    const updated = await prisma.softwareInstallation.update({
      where: { id },
      data: {
        assetId: data.assetId !== undefined ? data.assetId : existing.assetId,
        assignedUserId: data.assignedUserId !== undefined ? data.assignedUserId : existing.assignedUserId,
        installedVersion: data.installedVersion ?? existing.installedVersion,
        platform: data.platform ?? existing.platform,
        installationPath: data.installationPath !== undefined ? data.installationPath : existing.installationPath,
        installationDate: data.installationDate !== undefined ? (data.installationDate ? new Date(data.installationDate) : null) : existing.installationDate,
        notes: data.notes !== undefined ? data.notes : existing.notes,
        status,
      },
      include: {
        product: true,
        asset: true,
        assignedUser: true,
        licenseAllocation: { include: { license: true } },
      },
    });

    if (data.licenseId) {
      await this.allocateLicenseSeat(
        data.licenseId,
        {
          installationId: updated.id,
          userId: data.assignedUserId || undefined,
        },
        userId
      );
    }

    await AuditService.log({
      userId,
      action: 'SOFTWARE_INSTALLATION_UPDATED',
      entity: 'SoftwareInstallation',
      entityId: updated.id,
      description: `Updated installation record of ${existing.product.name} (v${updated.installedVersion})`,
    });

    return updated;
  }

  static async deleteInstallation(id: string, userId?: string) {
    const existing = await prisma.softwareInstallation.findUnique({
      where: { id },
      include: { product: true },
    });
    if (!existing) {
      throw new AppError('Software installation not found', 404);
    }

    await prisma.softwareInstallation.delete({ where: { id } });

    await AuditService.log({
      userId,
      action: 'SOFTWARE_INSTALLATION_REMOVED',
      entity: 'SoftwareInstallation',
      entityId: id,
      description: `De-registered installation of ${existing.product.name} (v${existing.installedVersion})`,
    });

    return { message: 'Installation record deleted successfully' };
  }

  // ===========================================================================
  // SOFTWARE LICENSES
  // ===========================================================================

  static async getAllLicenses(query: {
    page?: number;
    limit?: number;
    search?: string;
    type?: LicenseType;
    status?: LicenseStatus;
  }) {
    const page = Math.max(1, parseInt(String(query.page || 1), 10) || 1);
    const limit = Math.max(1, parseInt(String(query.limit || 15), 10) || 15);
    const skip = (page - 1) * limit;

    const where: Prisma.SoftwareLicenseWhereInput = {};

    if (query.type) where.licenseType = query.type;
    if (query.status) where.status = query.status;

    if (query.search) {
      where.OR = [
        { licenseName: { contains: query.search, mode: 'insensitive' } },
        { vendor: { contains: query.search, mode: 'insensitive' } },
        { product: { name: { contains: query.search, mode: 'insensitive' } } },
      ];
    }

    const [rawLicenses, total] = await Promise.all([
      prisma.softwareLicense.findMany({
        where,
        skip,
        take: limit,
        orderBy: { expiryDate: 'asc' },
        include: {
          product: {
            select: { id: true, name: true, category: true, publisher: true },
          },
          allocations: {
            include: {
              installation: {
                select: {
                  id: true,
                  installedVersion: true,
                  platform: true,
                  asset: { select: { id: true, assetTag: true, name: true } },
                },
              },
              user: {
                select: { id: true, name: true, email: true, department: true },
              },
            },
          },
        },
      }),
      prisma.softwareLicense.count({ where }),
    ]);

    // Compute live seat statistics & dynamic status validation
    const licenses = rawLicenses.map((lic) => {
      const allocatedSeats = lic.allocations.length;
      const availableSeats = Math.max(0, lic.totalSeats - allocatedSeats);
      const isOverAllocated = allocatedSeats > lic.totalSeats;

      let computedStatus = lic.status;
      if (isOverAllocated) {
        computedStatus = LicenseStatus.OVER_ALLOCATED;
      } else if (lic.expiryDate) {
        const now = new Date();
        const expiry = new Date(lic.expiryDate);
        const daysToExpiry = Math.ceil((expiry.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
        if (daysToExpiry <= 0) {
          computedStatus = LicenseStatus.EXPIRED;
        } else if (daysToExpiry <= 30) {
          computedStatus = LicenseStatus.EXPIRING_SOON;
        }
      }

      return {
        ...lic,
        allocatedSeats,
        availableSeats,
        status: computedStatus,
        utilizationPercentage: lic.totalSeats > 0 ? Math.round((allocatedSeats / lic.totalSeats) * 100) : 100,
      };
    });

    return {
      licenses,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  static async createLicense(
    data: {
      softwareProductId: string;
      licenseName: string;
      licenseKeyIdentifier?: string;
      licenseType?: LicenseType;
      vendor: string;
      totalSeats: number;
      cost?: number;
      renewalCost?: number;
      purchaseDate?: string;
      expiryDate?: string;
      renewalDate?: string;
      status?: LicenseStatus;
      notes?: string;
    },
    userId?: string
  ) {
    const product = await prisma.softwareProduct.findUnique({
      where: { id: data.softwareProductId },
    });
    if (!product) {
      throw new AppError('Software product not found', 404);
    }

    // Default status assessment
    let status = data.status || LicenseStatus.ACTIVE;
    if (data.expiryDate) {
      const days = Math.ceil((new Date(data.expiryDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24));
      if (days <= 0) status = LicenseStatus.EXPIRED;
      else if (days <= 30) status = LicenseStatus.EXPIRING_SOON;
    }

    const license = await prisma.softwareLicense.create({
      data: {
        softwareProductId: data.softwareProductId,
        licenseName: data.licenseName,
        licenseKeyIdentifier: data.licenseKeyIdentifier || `LIC-ID-${Math.floor(100000 + Math.random() * 900000)}`,
        licenseType: data.licenseType || LicenseType.SUBSCRIPTION,
        vendor: data.vendor,
        totalSeats: data.totalSeats,
        cost: data.cost ? new Prisma.Decimal(data.cost) : null,
        renewalCost: data.renewalCost ? new Prisma.Decimal(data.renewalCost) : null,
        purchaseDate: data.purchaseDate ? new Date(data.purchaseDate) : null,
        expiryDate: data.expiryDate ? new Date(data.expiryDate) : null,
        renewalDate: data.renewalDate ? new Date(data.renewalDate) : null,
        status,
        notes: data.notes,
      },
      include: { product: true },
    });

    await AuditService.log({
      userId,
      action: 'SOFTWARE_LICENSE_CREATED',
      entity: 'SoftwareLicense',
      entityId: license.id,
      description: `Created software license '${license.licenseName}' with ${license.totalSeats} seats (${license.licenseType})`,
    });

    return license;
  }

  static async updateLicense(
    id: string,
    data: {
      softwareProductId?: string;
      licenseName?: string;
      licenseKeyIdentifier?: string;
      licenseType?: LicenseType;
      vendor?: string;
      totalSeats?: number;
      cost?: number;
      renewalCost?: number;
      purchaseDate?: string;
      expiryDate?: string;
      renewalDate?: string;
      status?: LicenseStatus;
      notes?: string;
    },
    userId?: string
  ) {
    const existing = await prisma.softwareLicense.findUnique({
      where: { id },
      include: { allocations: true },
    });
    if (!existing) {
      throw new AppError('Software license not found', 404);
    }

    const updated = await prisma.softwareLicense.update({
      where: { id },
      data: {
        softwareProductId: data.softwareProductId ?? existing.softwareProductId,
        licenseName: data.licenseName ?? existing.licenseName,
        licenseKeyIdentifier: data.licenseKeyIdentifier !== undefined ? data.licenseKeyIdentifier : existing.licenseKeyIdentifier,
        licenseType: data.licenseType ?? existing.licenseType,
        vendor: data.vendor ?? existing.vendor,
        totalSeats: data.totalSeats !== undefined ? data.totalSeats : existing.totalSeats,
        cost: data.cost !== undefined ? (data.cost !== null ? new Prisma.Decimal(data.cost) : null) : existing.cost,
        renewalCost: data.renewalCost !== undefined ? (data.renewalCost !== null ? new Prisma.Decimal(data.renewalCost) : null) : existing.renewalCost,
        purchaseDate: data.purchaseDate !== undefined ? (data.purchaseDate ? new Date(data.purchaseDate) : null) : existing.purchaseDate,
        expiryDate: data.expiryDate !== undefined ? (data.expiryDate ? new Date(data.expiryDate) : null) : existing.expiryDate,
        renewalDate: data.renewalDate !== undefined ? (data.renewalDate ? new Date(data.renewalDate) : null) : existing.renewalDate,
        status: data.status ?? existing.status,
        notes: data.notes !== undefined ? data.notes : existing.notes,
      },
      include: { product: true, allocations: true },
    });

    await AuditService.log({
      userId,
      action: 'SOFTWARE_LICENSE_UPDATED',
      entity: 'SoftwareLicense',
      entityId: updated.id,
      description: `Updated software license '${updated.licenseName}'`,
    });

    return updated;
  }

  static async deleteLicense(id: string, userId?: string) {
    const existing = await prisma.softwareLicense.findUnique({ where: { id } });
    if (!existing) {
      throw new AppError('Software license not found', 404);
    }

    await prisma.softwareLicense.delete({ where: { id } });

    await AuditService.log({
      userId,
      action: 'SOFTWARE_LICENSE_DELETED',
      entity: 'SoftwareLicense',
      entityId: id,
      description: `Deleted license contract '${existing.licenseName}'`,
    });

    return { message: 'License record deleted successfully' };
  }

  static async allocateLicenseSeat(
    licenseId: string,
    data: { installationId?: string | null; userId?: string | null; notes?: string | null },
    adminUserId?: string
  ) {
    const license = await prisma.softwareLicense.findUnique({
      where: { id: licenseId },
      include: { allocations: true },
    });

    if (!license) {
      throw new AppError('Software license not found', 404);
    }

    // Check if installation is already allocated
    if (data.installationId) {
      const existing = await prisma.softwareLicenseAllocation.findUnique({
        where: { installationId: data.installationId },
      });
      if (existing) {
        if (existing.licenseId === licenseId) {
          return existing; // already allocated to this license
        }
        // Remove old allocation first
        await prisma.softwareLicenseAllocation.delete({ where: { id: existing.id } });
      }
    }

    const allocation = await prisma.softwareLicenseAllocation.create({
      data: {
        licenseId,
        installationId: data.installationId || null,
        userId: data.userId || null,
        notes: data.notes || null,
      },
      include: {
        installation: true,
        user: true,
      },
    });

    // Check if over-allocated
    const currentCount = license.allocations.length + 1;
    if (currentCount > license.totalSeats) {
      await prisma.softwareLicense.update({
        where: { id: licenseId },
        data: { status: LicenseStatus.OVER_ALLOCATED },
      });
    }

    await AuditService.log({
      userId: adminUserId,
      action: 'LICENSE_SEAT_ALLOCATED',
      entity: 'SoftwareLicenseAllocation',
      entityId: allocation.id,
      description: `Allocated seat of '${license.licenseName}' to ${allocation.user?.name || allocation.installation?.installedVersion || 'Instance'}`,
    });

    return allocation;
  }

  static async deallocateLicenseSeat(allocationId: string, userId?: string) {
    const allocation = await prisma.softwareLicenseAllocation.findUnique({
      where: { id: allocationId },
      include: { license: { include: { allocations: true } } },
    });

    if (!allocation) {
      throw new AppError('License seat allocation not found', 404);
    }

    await prisma.softwareLicenseAllocation.delete({ where: { id: allocationId } });

    // Re-check over-allocation
    const remainingCount = allocation.license.allocations.length - 1;
    if (remainingCount <= allocation.license.totalSeats && allocation.license.status === LicenseStatus.OVER_ALLOCATED) {
      await prisma.softwareLicense.update({
        where: { id: allocation.licenseId },
        data: { status: LicenseStatus.ACTIVE },
      });
    }

    await AuditService.log({
      userId,
      action: 'LICENSE_SEAT_DEALLOCATED',
      entity: 'SoftwareLicenseAllocation',
      entityId: allocationId,
      description: `Revoked seat allocation for license '${allocation.license.licenseName}'`,
    });

    return { message: 'License seat deallocated successfully' };
  }

  // ===========================================================================
  // SOFTWARE METRICS & DASHBOARD INTEGRATION
  // ===========================================================================

  static async getSoftwareDashboardMetrics() {
    const now = new Date();
    const thirtyDaysAhead = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);

    const [
      totalProducts,
      totalInstallations,
      upToDateInstallations,
      updateAvailableInstallations,
      urgentSecurityUpdates,
      compatibilityReviewInstallations,
      failedChecks,
      totalLicenses,
      expiringLicensesCount,
      expiredLicensesCount,
      overAllocatedLicensesCount,
      allLicensesForCost,
    ] = await Promise.all([
      prisma.softwareProduct.count(),
      prisma.softwareInstallation.count(),
      prisma.softwareInstallation.count({ where: { status: VersionCheckStatus.UP_TO_DATE } }),
      prisma.softwareInstallation.count({ where: { status: VersionCheckStatus.UPDATE_AVAILABLE } }),
      prisma.softwareInstallation.count({ where: { status: VersionCheckStatus.SECURITY_UPDATE_URGENT } }),
      prisma.softwareInstallation.count({ where: { status: VersionCheckStatus.COMPATIBILITY_REVIEW } }),
      prisma.softwareProduct.count({ where: { checkStatus: VersionCheckStatus.CHECK_FAILED } }),
      prisma.softwareLicense.count(),
      prisma.softwareLicense.count({
        where: {
          expiryDate: {
            gte: now,
            lte: thirtyDaysAhead,
          },
        },
      }),
      prisma.softwareLicense.count({
        where: {
          expiryDate: {
            lt: now,
          },
        },
      }),
      prisma.softwareLicense.count({
        where: {
          status: LicenseStatus.OVER_ALLOCATED,
        },
      }),
      prisma.softwareLicense.findMany({
        select: {
          cost: true,
          renewalCost: true,
          totalSeats: true,
          _count: { select: { allocations: true } },
        },
      }),
    ]);

    const totalSpend = allLicensesForCost.reduce(
      (acc, lic) => acc + (lic.cost ? Number(lic.cost) : 0),
      0
    );

    const annualRenewalCost = allLicensesForCost.reduce(
      (acc, lic) => acc + (lic.renewalCost ? Number(lic.renewalCost) : 0),
      0
    );

    const totalPurchasedSeats = allLicensesForCost.reduce((acc, lic) => acc + lic.totalSeats, 0);
    const totalAllocatedSeats = allLicensesForCost.reduce((acc, lic) => acc + lic._count.allocations, 0);

    return {
      totalProducts,
      totalInstallations,
      upToDateInstallations,
      updateAvailableInstallations,
      urgentSecurityUpdates,
      compatibilityReviewInstallations,
      failedChecks,
      totalLicenses,
      expiringLicensesCount,
      expiredLicensesCount,
      overAllocatedLicensesCount,
      totalPurchasedSeats,
      totalAllocatedSeats,
      totalSoftwareSpend: totalSpend,
      annualRenewalCost,
      complianceRate:
        totalInstallations > 0
          ? Math.round((upToDateInstallations / totalInstallations) * 100)
          : 100,
    };
  }
}

