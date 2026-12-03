export type Role = 'ADMIN' | 'MANAGER' | 'EMPLOYEE';

export type SoftwareCategory =
  | 'OPERATING_SYSTEM'
  | 'BROWSER'
  | 'DEVELOPER_TOOL'
  | 'PRODUCTIVITY'
  | 'DATABASE'
  | 'SECURITY'
  | 'COLLABORATION'
  | 'BACKUP'
  | 'DEVICE_MANAGEMENT';

export type VersionCheckStatus =
  | 'UP_TO_DATE'
  | 'UPDATE_AVAILABLE'
  | 'SECURITY_UPDATE_URGENT'
  | 'COMPATIBILITY_REVIEW'
  | 'CHECK_FAILED'
  | 'SOURCE_UNSUPPORTED'
  | 'NOT_CHECKED';

export type VersionCheckSource =
  | 'GITHUB_RELEASE'
  | 'NPM_REGISTRY'
  | 'PYPI'
  | 'DOCKER_HUB'
  | 'VENDOR_FEED'
  | 'NONE';

export type LicenseType =
  | 'PERPETUAL'
  | 'SUBSCRIPTION'
  | 'SEAT_BASED'
  | 'CONCURRENT'
  | 'OPEN_SOURCE'
  | 'SITE_LICENSE';

export type LicenseStatus =
  | 'ACTIVE'
  | 'EXPIRING_SOON'
  | 'EXPIRED'
  | 'OVER_ALLOCATED';

export interface SoftwareProduct {
  id: string;
  name: string;
  publisher: string;
  category: SoftwareCategory;
  description?: string | null;
  websiteUrl?: string | null;
  versionCheckSource: VersionCheckSource;
  versionCheckIdentifier?: string | null;
  currentLatestVersion?: string | null;
  currentReleaseDate?: string | null;
  latestSecurityAdvisory?: string | null;
  supportedPlatforms?: string | null;
  licenseModel?: string | null;
  lastCheckedAt?: string | null;
  checkStatus: VersionCheckStatus;
  checkMessage?: string | null;
  createdAt: string;
  updatedAt: string;
  installations?: SoftwareInstallation[];
  licenses?: SoftwareLicense[];
  checkHistory?: SoftwareVersionCheckHistory[];
  _count?: {
    installations: number;
    licenses: number;
  };
}

export interface SoftwareInstallation {
  id: string;
  softwareProductId: string;
  assetId?: string | null;
  assignedUserId?: string | null;
  installedVersion: string;
  platform: string;
  installationPath?: string | null;
  status: VersionCheckStatus;
  notes?: string | null;
  installationDate?: string | null;
  lastSuccessfulCheckAt?: string | null;
  latestCheckOutcome?: string | null;
  createdAt: string;
  updatedAt: string;
  product?: SoftwareProduct;
  asset?: Asset | null;
  assignedUser?: User | null;
  licenseAllocation?: SoftwareLicenseAllocation | null;
}

export interface SoftwareLicense {
  id: string;
  softwareProductId: string;
  licenseName: string;
  licenseKeyIdentifier?: string | null;
  licenseKeyEncrypted?: string | null;
  licenseType: LicenseType;
  vendor: string;
  totalSeats: number;
  allocatedSeats?: number;
  availableSeats?: number;
  utilizationPercentage?: number;
  cost?: number | string | null;
  renewalCost?: number | string | null;
  purchaseDate?: string | null;
  expiryDate?: string | null;
  renewalDate?: string | null;
  status: LicenseStatus;
  notes?: string | null;
  createdAt: string;
  updatedAt: string;
  product?: SoftwareProduct;
  allocations?: SoftwareLicenseAllocation[];
}

export interface SoftwareLicenseAllocation {
  id: string;
  licenseId: string;
  installationId?: string | null;
  userId?: string | null;
  allocatedAt: string;
  notes?: string | null;
  license?: SoftwareLicense;
  installation?: SoftwareInstallation;
  user?: User;
}

export interface SoftwareVersionCheckHistory {
  id: string;
  softwareProductId: string;
  checkedAt: string;
  status: VersionCheckStatus;
  latestVersionFound?: string | null;
  releaseUrl?: string | null;
  releaseNotes?: string | null;
  isSecurityUpdate: boolean;
  securityAdvisories?: any;
  rawResponse?: any;
  errorDetails?: string | null;
  product?: { name: string };
}

export interface SoftwareMetrics {
  totalProducts: number;
  totalInstallations: number;
  upToDateInstallations: number;
  updateAvailableInstallations: number;
  urgentSecurityUpdates: number;
  compatibilityReviewInstallations: number;
  failedChecks: number;
  totalLicenses: number;
  expiringLicensesCount: number;
  expiredLicensesCount: number;
  overAllocatedLicensesCount: number;
  totalPurchasedSeats: number;
  totalAllocatedSeats: number;
  totalSoftwareSpend: number;
  annualRenewalCost: number;
  complianceRate: number;
}
export type UserStatus = 'ACTIVE' | 'INACTIVE';
export type AssetStatus = 'AVAILABLE' | 'ASSIGNED' | 'UNDER_MAINTENANCE' | 'DAMAGED' | 'LOST' | 'RETIRED';
export type AssignmentStatus = 'ACTIVE' | 'RETURNED';
export type MaintenanceType = 'PREVENTIVE' | 'CORRECTIVE' | 'INSPECTION' | 'ROUTINE';
export type MaintenanceStatus = 'SCHEDULED' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';
export type ReportType = 'DAMAGE' | 'LOSS' | 'ISSUE';
export type ReportStatus = 'PENDING' | 'UNDER_REVIEW' | 'RESOLVED' | 'REJECTED';
export type RfidScanStatus = 'MATCHED' | 'UNREGISTERED' | 'DUPLICATE_IGNORED' | 'ERROR';

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  department?: string | null;
  phone?: string | null;
  status: UserStatus;
  rfidCardId?: string | null;
  createdAt: string;
  updatedAt?: string;
  assignments?: AssetAssignment[];
  reports?: AssetReport[];
  _count?: {
    assignments: number;
    reports: number;
  };
}

export interface Asset {
  id: string;
  assetTag: string;
  name: string;
  category: string;
  description?: string | null;
  serialNumber?: string | null;
  rfidUid?: string | null;
  manufacturer?: string | null;
  model?: string | null;
  purchaseDate?: string | null;
  purchasePrice?: number | string | null;
  warrantyExpiry?: string | null;
  status: AssetStatus;
  location?: string | null;
  condition?: string | null;
  createdAt: string;
  updatedAt: string;
  assignments?: AssetAssignment[];
  maintenances?: Maintenance[];
  reports?: AssetReport[];
  rfidScans?: RfidScanLog[];
  softwareInstallations?: SoftwareInstallation[];
  softwareProductId?: string | null;
  softwareProduct?: SoftwareProduct | null;
  _count?: {
    assignments: number;
    maintenances: number;
    reports: number;
    rfidScans?: number;
    softwareInstallations?: number;
  };
}

export interface RfidScanLog {
  id: string;
  rfidUid: string;
  assetId?: string | null;
  userId?: string | null;
  readerId?: string | null;
  location?: string | null;
  scanResult: RfidScanStatus;
  notes?: string | null;
  scannedAt: string;
  asset?: Asset | null;
  user?: User | null;
}

export interface AssetAssignment {
  id: string;
  assetId: string;
  userId: string;
  assignedAt: string;
  returnedAt?: string | null;
  notes?: string | null;
  status: AssignmentStatus;
  createdAt: string;
  updatedAt?: string;
  asset?: Asset;
  user?: User;
}

export interface Maintenance {
  id: string;
  assetId: string;
  title: string;
  description?: string | null;
  maintenanceType: MaintenanceType;
  scheduledDate?: string | null;
  completedDate?: string | null;
  cost?: number | string | null;
  status: MaintenanceStatus;
  performedBy?: string | null;
  createdAt: string;
  updatedAt: string;
  asset?: Asset;
}

export interface AssetReport {
  id: string;
  assetId: string;
  reportedBy: string;
  type: ReportType;
  description: string;
  status: ReportStatus;
  createdAt: string;
  resolvedAt?: string | null;
  asset?: Asset;
  reporter?: User;
}

export interface AuditLog {
  id: string;
  userId?: string | null;
  action: string;
  entity: string;
  entityId?: string | null;
  description: string;
  createdAt: string;
  user?: {
    id: string;
    name: string;
    email: string;
    role: Role;
  } | null;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
  pagination?: PaginationMeta;
  errors?: unknown;
}

export interface DashboardStats {
  summary: {
    totalAssets: number;
    availableAssets: number;
    assignedAssets: number;
    maintenanceAssets: number;
    damagedAssets: number;
    lostAssets: number;
    retiredAssets: number;
    totalUsers: number;
    activeAssignments: number;
    pendingReports: number;
    totalMaintenances: number;
    activeMaintenances: number;
    totalMaintenanceCost: number | string;
    avgMaintenanceCost: number | string;
    // Software extensions
    totalSoftwareInstallations?: number;
    softwareUpdatesAvailable?: number;
    urgentSecurityUpdates?: number;
    failedVersionChecks?: number;
    expiringLicenses?: number;
    upcomingRenewals?: number;
  };
  software?: SoftwareMetrics;
  charts: {
    assetsByCategory: { category: string; count: number }[];
    assetsByStatus: { status: AssetStatus; count: number }[];
    assetsByLocation: { location: string; count: number }[];
  };
  recentActivities: AuditLog[];
}

export interface HealthProbabilities {
  HEALTHY: number;
  MAINTENANCE_REQUIRED: number;
  REPLACE_SOON: number;
}

export interface HealthFactor {
  key: string;
  label: string;
  impact: 'POSITIVE' | 'NEUTRAL' | 'NEGATIVE' | 'CRITICAL';
  icon: string;
}

export interface HealthRecommendation {
  id: string;
  title: string;
  description: string;
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
  category: string;
}

export interface AssetHealthPrediction {
  id: string;
  assetId: string;
  healthScore: number;
  status: 'HEALTHY' | 'MAINTENANCE_REQUIRED' | 'REPLACE_SOON';
  riskLevel: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  probabilities: HealthProbabilities;
  factors: HealthFactor[];
  recommendations: HealthRecommendation[];
  modelVersion: string;
  predictedAt: string;
  createdAt: string;
}

export interface HealthOverviewStats {
  totalAssets: number;
  analyzedAssets: number;
  unanalyzedAssets: number;
  avgHealthScore: number;
  statusCounts: {
    HEALTHY: number;
    MAINTENANCE_REQUIRED: number;
    REPLACE_SOON: number;
  };
  riskCounts: {
    LOW: number;
    MEDIUM: number;
    HIGH: number;
    CRITICAL: number;
  };
  recentPredictions: AssetHealthPrediction[];
}

