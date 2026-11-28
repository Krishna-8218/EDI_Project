import api from './client';
import {
  SoftwareProduct,
  SoftwareInstallation,
  SoftwareLicense,
  SoftwareLicenseAllocation,
  SoftwareMetrics,
  SoftwareCategory,
  VersionCheckStatus,
  VersionCheckSource,
  LicenseType,
  LicenseStatus,
} from '../types';

export interface GetSoftwareProductsParams {
  page?: number;
  limit?: number;
  search?: string;
  category?: SoftwareCategory;
  status?: VersionCheckStatus;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface CreateSoftwareProductInput {
  name: string;
  publisher: string;
  category: SoftwareCategory;
  description?: string;
  websiteUrl?: string;
  versionCheckSource?: VersionCheckSource;
  versionCheckIdentifier?: string;
  currentLatestVersion?: string;
  latestSecurityAdvisory?: string;
}

export interface UpdateSoftwareProductInput extends Partial<CreateSoftwareProductInput> {}

export interface GetInstallationsParams {
  page?: number;
  limit?: number;
  search?: string;
  productId?: string;
  assetId?: string;
  userId?: string;
  status?: VersionCheckStatus;
}

export interface CreateInstallationInput {
  softwareProductId: string;
  assetId?: string | null;
  assignedUserId?: string | null;
  installedVersion: string;
  platform: string;
  installationPath?: string;
  notes?: string;
  licenseId?: string | null;
}

export interface UpdateInstallationInput extends Partial<CreateInstallationInput> {}

export interface GetLicensesParams {
  page?: number;
  limit?: number;
  search?: string;
  type?: LicenseType;
  status?: LicenseStatus;
}

export interface CreateLicenseInput {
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
}

export interface UpdateLicenseInput extends Partial<CreateLicenseInput> {}

export interface AllocateSeatInput {
  installationId?: string | null;
  userId?: string | null;
  notes?: string;
}

export const softwareApi = {
  // Metrics
  getMetrics: () => api.get<SoftwareMetrics>('/software/metrics'),

  // Products
  getProducts: (params?: GetSoftwareProductsParams) =>
    api.get<SoftwareProduct[]>('/software/products', params),

  getProductById: (id: string) =>
    api.get<SoftwareProduct>(`/software/products/${id}`),

  createProduct: (data: CreateSoftwareProductInput) =>
    api.post<SoftwareProduct>('/software/products', data),

  updateProduct: (id: string, data: UpdateSoftwareProductInput) =>
    api.put<SoftwareProduct>(`/software/products/${id}`, data),

  deleteProduct: (id: string) =>
    api.delete<{ message: string }>(`/software/products/${id}`),

  // Version Checks
  checkForUpdates: (productId: string) =>
    api.post<SoftwareProduct>(`/software/products/${productId}/check`),

  checkAllUpdates: () =>
    api.post<any[]>('/software/products/check-all'),

  // Installations
  getInstallations: (params?: GetInstallationsParams) =>
    api.get<SoftwareInstallation[]>('/software/installations', params),

  createInstallation: (data: CreateInstallationInput) =>
    api.post<SoftwareInstallation>('/software/installations', data),

  updateInstallation: (id: string, data: UpdateInstallationInput) =>
    api.put<SoftwareInstallation>(`/software/installations/${id}`, data),

  deleteInstallation: (id: string) =>
    api.delete<{ message: string }>(`/software/installations/${id}`),

  // Licenses
  getLicenses: (params?: GetLicensesParams) =>
    api.get<SoftwareLicense[]>('/software/licenses', params),

  createLicense: (data: CreateLicenseInput) =>
    api.post<SoftwareLicense>('/software/licenses', data),

  updateLicense: (id: string, data: UpdateLicenseInput) =>
    api.put<SoftwareLicense>(`/software/licenses/${id}`, data),

  deleteLicense: (id: string) =>
    api.delete<{ message: string }>(`/software/licenses/${id}`),

  allocateSeat: (licenseId: string, data: AllocateSeatInput) =>
    api.post<SoftwareLicenseAllocation>(`/software/licenses/${licenseId}/allocate`, data),

  deallocateSeat: (allocationId: string) =>
    api.delete<{ message: string }>(`/software/licenses/allocations/${allocationId}`),
};

