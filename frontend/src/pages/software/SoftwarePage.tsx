import React, { useEffect, useState } from 'react';
import {
  Boxes,
  Plus,
  RefreshCw,
  Search,
  Filter,
  ShieldAlert,
  Laptop,
  CheckCircle2,
  AlertTriangle,
  Clock,
  KeyRound,
  ShieldCheck,
  AlertCircle,
  ExternalLink,
  ChevronRight,
  User as UserIcon,
  HardDrive,
  Trash2,
  Edit2,
  IndianRupee,
  Layers,
} from 'lucide-react';
import { Card, CardHeader } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { Badge } from '../../components/common/Badge';
import { EmptyState } from '../../components/common/EmptyState';
import { Pagination } from '../../components/common/Pagination';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { softwareApi } from '../../api/software.api';
import {
  SoftwareProduct,
  SoftwareInstallation,
  SoftwareLicense,
  SoftwareMetrics,
  SoftwareCategory,
  VersionCheckStatus,
  LicenseType,
} from '../../types';

// Modals
import { SoftwareProductModal } from './components/SoftwareProductModal';
import { SoftwareInstallationModal } from './components/SoftwareInstallationModal';
import { SoftwareLicenseModal } from './components/SoftwareLicenseModal';
import { AllocateSeatModal } from './components/AllocateSeatModal';
import { SoftwareProductDetailModal } from './components/SoftwareProductDetailModal';

export const SoftwarePage: React.FC = () => {
  const { user, canManageAssets, isAdmin } = useAuth();
  const { success, error } = useToast();

  const [activeTab, setActiveTab] = useState<'products' | 'installations' | 'licenses' | 'history'>('products');

  // Metrics
  const [metrics, setMetrics] = useState<SoftwareMetrics | null>(null);
  const [metricsLoading, setMetricsLoading] = useState(true);

  // Products
  const [products, setProducts] = useState<SoftwareProduct[]>([]);
  const [productsLoading, setProductsLoading] = useState(true);
  const [productSearch, setProductSearch] = useState('');
  const [productCategoryFilter, setProductCategoryFilter] = useState<SoftwareCategory | ''>('');
  const [productStatusFilter, setProductStatusFilter] = useState<VersionCheckStatus | ''>('');
  const [productPagination, setProductPagination] = useState({ page: 1, limit: 10, total: 0, totalPages: 1 });

  // Installations
  const [installations, setInstallations] = useState<SoftwareInstallation[]>([]);
  const [installationsLoading, setInstallationsLoading] = useState(true);
  const [installationSearch, setInstallationSearch] = useState('');
  const [installationStatusFilter, setInstallationStatusFilter] = useState<VersionCheckStatus | ''>('');
  const [installationPagination, setInstallationPagination] = useState({ page: 1, limit: 15, total: 0, totalPages: 1 });

  // Licenses
  const [licenses, setLicenses] = useState<SoftwareLicense[]>([]);
  const [licensesLoading, setLicensesLoading] = useState(true);
  const [licenseSearch, setLicenseSearch] = useState('');

  // Modals state
  const [productModalOpen, setProductModalOpen] = useState(false);
  const [productToEdit, setProductToEdit] = useState<SoftwareProduct | null>(null);

  const [installationModalOpen, setInstallationModalOpen] = useState(false);
  const [installationToEdit, setInstallationToEdit] = useState<SoftwareInstallation | null>(null);

  const [licenseModalOpen, setLicenseModalOpen] = useState(false);
  const [licenseToEdit, setLicenseToEdit] = useState<SoftwareLicense | null>(null);

  const [allocateModalOpen, setAllocateModalOpen] = useState(false);
  const [licenseForAllocation, setLicenseForAllocation] = useState<SoftwareLicense | null>(null);

  const [detailModalOpen, setDetailModalOpen] = useState(false);
  const [selectedProductId, setSelectedProductId] = useState<string | null>(null);

  // Confirmation dialogs
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<{ type: 'product' | 'installation' | 'license' | 'allocation'; id: string; name: string } | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  // Batch check updates loading
  const [batchChecking, setBatchChecking] = useState(false);
  const [checkingProductId, setCheckingProductId] = useState<string | null>(null);

  // Fetch telemetry
  const fetchMetrics = async () => {
    try {
      const res = await softwareApi.getMetrics();
      if (res.data) setMetrics(res.data);
    } catch (err) {
      console.error('Failed to load software metrics', err);
    } finally {
      setMetricsLoading(false);
    }
  };

  const fetchProducts = async (page = 1) => {
    setProductsLoading(true);
    try {
      const res = await softwareApi.getProducts({
        page,
        limit: 10,
        search: productSearch.trim() || undefined,
        category: (productCategoryFilter as SoftwareCategory) || undefined,
        status: (productStatusFilter as VersionCheckStatus) || undefined,
      });
      if (res.data) {
        setProducts(res.data);
        if (res.pagination) setProductPagination(res.pagination);
      }
    } catch (err: any) {
      error(err.message || 'Failed to load software products');
    } finally {
      setProductsLoading(false);
    }
  };

  const fetchInstallations = async (page = 1) => {
    setInstallationsLoading(true);
    try {
      const res = await softwareApi.getInstallations({
        page,
        limit: 15,
        search: installationSearch.trim() || undefined,
        status: (installationStatusFilter as VersionCheckStatus) || undefined,
      });
      if (res.data) {
        setInstallations(res.data);
        if (res.pagination) setInstallationPagination(res.pagination);
      }
    } catch (err: any) {
      error(err.message || 'Failed to load installations');
    } finally {
      setInstallationsLoading(false);
    }
  };

  const fetchLicenses = async () => {
    setLicensesLoading(true);
    try {
      const res = await softwareApi.getLicenses({
        search: licenseSearch.trim() || undefined,
      });
      if (res.data) setLicenses(res.data);
    } catch (err: any) {
      error(err.message || 'Failed to load licenses');
    } finally {
      setLicensesLoading(false);
    }
  };

  useEffect(() => {
    fetchMetrics();
  }, []);

  useEffect(() => {
    if (activeTab === 'products') fetchProducts(1);
    if (activeTab === 'installations') fetchInstallations(1);
    if (activeTab === 'licenses') fetchLicenses();
  }, [activeTab]);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (activeTab === 'products') fetchProducts(1);
    }, 250);
    return () => clearTimeout(timer);
  }, [productSearch, productCategoryFilter, productStatusFilter]);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (activeTab === 'installations') fetchInstallations(1);
    }, 250);
    return () => clearTimeout(timer);
  }, [installationSearch, installationStatusFilter]);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (activeTab === 'licenses') fetchLicenses();
    }, 250);
    return () => clearTimeout(timer);
  }, [licenseSearch]);

  // Single product check
  const handleSingleCheck = async (productId: string, productName: string) => {
    setCheckingProductId(productId);
    try {
      const res = await softwareApi.checkForUpdates(productId);
      if (res.data) {
        success(`Version check complete for ${productName}: ${res.data.checkStatus}`);
        fetchProducts(productPagination.page);
        fetchMetrics();
      }
    } catch (err: any) {
      error(err.message || 'Failed to check version updates');
    } finally {
      setCheckingProductId(null);
    }
  };

  // Batch check
  const handleBatchCheck = async () => {
    setBatchChecking(true);
    try {
      const res = await softwareApi.checkAllUpdates();
      success(`Checked ${res.data?.length ?? 0} software feeds against verified vendor APIs.`);
      fetchProducts(productPagination.page);
      fetchMetrics();
      if (activeTab === 'installations') fetchInstallations(installationPagination.page);
    } catch (err: any) {
      error(err.message || 'Batch update check failed');
    } finally {
      setBatchChecking(false);
    }
  };

  // Delete handler
  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    setDeleteLoading(true);
    try {
      if (deleteTarget.type === 'product') {
        await softwareApi.deleteProduct(deleteTarget.id);
        success(`Software product '${deleteTarget.name}' deleted.`);
        fetchProducts(productPagination.page);
      } else if (deleteTarget.type === 'installation') {
        await softwareApi.deleteInstallation(deleteTarget.id);
        success('Installation record removed.');
        fetchInstallations(installationPagination.page);
      } else if (deleteTarget.type === 'license') {
        await softwareApi.deleteLicense(deleteTarget.id);
        success(`License '${deleteTarget.name}' removed.`);
        fetchLicenses();
      } else if (deleteTarget.type === 'allocation') {
        await softwareApi.deallocateSeat(deleteTarget.id);
        success('License seat deallocated.');
        fetchLicenses();
      }
      fetchMetrics();
      setDeleteConfirmOpen(false);
      setDeleteTarget(null);
    } catch (err: any) {
      error(err.message || 'Deletion failed.');
    } finally {
      setDeleteLoading(false);
    }
  };

  const getStatusBadge = (status: VersionCheckStatus) => {
    switch (status) {
      case 'UP_TO_DATE':
        return <Badge status="UP_TO_DATE">Up to Date</Badge>;
      case 'UPDATE_AVAILABLE':
        return <Badge status="UPDATE_AVAILABLE">Update Available</Badge>;
      case 'SECURITY_UPDATE_URGENT':
        return <Badge status="SECURITY_UPDATE_URGENT">Security Urgent</Badge>;
      case 'COMPATIBILITY_REVIEW':
        return <Badge status="COMPATIBILITY_REVIEW">Compatibility Review</Badge>;
      case 'CHECK_FAILED':
        return <Badge status="CHECK_FAILED">Check Failed</Badge>;
      case 'SOURCE_UNSUPPORTED':
        return <Badge status="SOURCE_UNSUPPORTED">Manual Feed</Badge>;
      default:
        return <Badge status="NOT_CHECKED">Not Checked</Badge>;
    }
  };

  return (
    <div className="space-y-6 sm:space-y-7">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-1">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-indigo-600 text-white shadow-sm">
              <Boxes className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
                Software Asset Management
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                Official version monitoring, device installation inventory, and seat compliance tracking
              </p>
            </div>
          </div>
        </div>

        {/* Global Action Buttons */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {canManageAssets && (
            <Button
              variant="secondary"
              size="sm"
              icon={<RefreshCw className={`w-3.5 h-3.5 ${batchChecking ? 'animate-spin' : ''}`} />}
              onClick={handleBatchCheck}
              disabled={batchChecking}
            >
              {batchChecking ? 'Checking Feeds...' : 'Check All Updates'}
            </Button>
          )}

          {canManageAssets && (
            <Button
              variant="primary"
              size="sm"
              icon={<Plus className="w-3.5 h-3.5" />}
              onClick={() => {
                if (activeTab === 'licenses') {
                  setLicenseToEdit(null);
                  setLicenseModalOpen(true);
                } else if (activeTab === 'installations') {
                  setInstallationToEdit(null);
                  setInstallationModalOpen(true);
                } else {
                  setProductToEdit(null);
                  setProductModalOpen(true);
                }
              }}
            >
              {activeTab === 'licenses'
                ? 'Add License'
                : activeTab === 'installations'
                ? 'Register Installation'
                : 'Catalog Product'}
            </Button>
          )}
        </div>
      </div>

      {/* KPI Telemetry Banner */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4">
        <Card className="p-4 flex flex-col justify-between">
          <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
            Tracked Products
          </span>
          <div className="text-2xl font-bold text-slate-900 dark:text-white mt-2">
            {metrics?.totalProducts ?? 0}
          </div>
          <span className="text-[11px] text-slate-400 mt-0.5">Across 9 IT categories</span>
        </Card>

        <Card className="p-4 flex flex-col justify-between">
          <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
            Installations
          </span>
          <div className="text-2xl font-bold text-slate-900 dark:text-white mt-2">
            {metrics?.totalInstallations ?? 0}
          </div>
          <span className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium mt-0.5">
            {metrics?.complianceRate ?? 100}% up to date
          </span>
        </Card>

        <Card className="p-4 flex flex-col justify-between">
          <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
            Updates Available
          </span>
          <div className="text-2xl font-bold text-blue-600 dark:text-blue-400 mt-2">
            {metrics?.updateAvailableInstallations ?? 0}
          </div>
          <span className="text-[11px] text-slate-400 mt-0.5">Tested vendor upgrades</span>
        </Card>

        <Card className={`p-4 flex flex-col justify-between border ${
          (metrics?.urgentSecurityUpdates ?? 0) > 0
            ? 'border-rose-300 dark:border-rose-900/60 bg-rose-50/50 dark:bg-rose-950/20'
            : ''
        }`}>
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-rose-600 dark:text-rose-400 uppercase tracking-wider">
              Security Urgent
            </span>
            {(metrics?.urgentSecurityUpdates ?? 0) > 0 && (
              <ShieldAlert className="w-4 h-4 text-rose-600 animate-pulse" />
            )}
          </div>
          <div className="text-2xl font-bold text-rose-600 dark:text-rose-400 mt-2">
            {metrics?.urgentSecurityUpdates ?? 0}
          </div>
          <span className="text-[11px] text-rose-500 mt-0.5">Active CVE advisories</span>
        </Card>

        <Card className="p-4 flex flex-col justify-between">
          <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
            Active Licenses
          </span>
          <div className="text-2xl font-bold text-slate-900 dark:text-white mt-2">
            {metrics?.totalLicenses ?? 0}
          </div>
          <span className="text-[11px] text-slate-400 mt-0.5">
            {metrics?.totalAllocatedSeats ?? 0}/{metrics?.totalPurchasedSeats ?? 0} seats in use
          </span>
        </Card>

        <Card className={`p-4 flex flex-col justify-between border ${
          (metrics?.expiringLicensesCount ?? 0) > 0 || (metrics?.overAllocatedLicensesCount ?? 0) > 0
            ? 'border-amber-300 dark:border-amber-900/60 bg-amber-50/50 dark:bg-amber-950/20'
            : ''
        }`}>
          <span className="text-[11px] font-semibold text-amber-600 dark:text-amber-400 uppercase tracking-wider">
            License Alerts
          </span>
          <div className="text-2xl font-bold text-amber-600 dark:text-amber-400 mt-2">
            {(metrics?.expiringLicensesCount ?? 0) + (metrics?.overAllocatedLicensesCount ?? 0)}
          </div>
          <span className="text-[11px] text-amber-500 mt-0.5">
            {metrics?.expiringLicensesCount ?? 0} expiring • {metrics?.overAllocatedLicensesCount ?? 0} over-allocated
          </span>
        </Card>
      </div>

      {/* Main Tab Navigation */}
      <div className="border-b border-slate-200 dark:border-slate-800 flex items-center gap-1 sm:gap-2 overflow-x-auto select-none">
        <button
          onClick={() => setActiveTab('products')}
          className={`pb-3 px-3 text-xs sm:text-sm font-semibold transition-colors border-b-2 cursor-pointer flex items-center gap-2 shrink-0 ${
            activeTab === 'products'
              ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400'
              : 'border-transparent text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200'
          }`}
        >
          <Boxes className="w-4 h-4" />
          Software Catalog ({products.length})
        </button>

        <button
          onClick={() => setActiveTab('installations')}
          className={`pb-3 px-3 text-xs sm:text-sm font-semibold transition-colors border-b-2 cursor-pointer flex items-center gap-2 shrink-0 ${
            activeTab === 'installations'
              ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400'
              : 'border-transparent text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200'
          }`}
        >
          <Laptop className="w-4 h-4" />
          Device Installations ({metrics?.totalInstallations ?? installations.length})
        </button>

        <button
          onClick={() => setActiveTab('licenses')}
          className={`pb-3 px-3 text-xs sm:text-sm font-semibold transition-colors border-b-2 cursor-pointer flex items-center gap-2 shrink-0 ${
            activeTab === 'licenses'
              ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400'
              : 'border-transparent text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200'
          }`}
        >
          <KeyRound className="w-4 h-4" />
          Licenses & Subscriptions ({licenses.length})
        </button>

        <button
          onClick={() => setActiveTab('history')}
          className={`pb-3 px-3 text-xs sm:text-sm font-semibold transition-colors border-b-2 cursor-pointer flex items-center gap-2 shrink-0 ${
            activeTab === 'history'
              ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400'
              : 'border-transparent text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200'
          }`}
        >
          <ShieldAlert className="w-4 h-4" />
          Security Advisories & History
        </button>
      </div>

      {/* =====================================================================
          TAB 1: SOFTWARE PRODUCTS CATALOG
          ===================================================================== */}
      {activeTab === 'products' && (
        <div className="space-y-4">
          {/* Filters Bar */}
          <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Search products, publishers, or descriptions..."
                value={productSearch}
                onChange={(e) => setProductSearch(e.target.value)}
                className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={productCategoryFilter}
                onChange={(e) => setProductCategoryFilter(e.target.value as SoftwareCategory)}
                className="px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 focus:outline-none focus:border-indigo-500"
              >
                <option value="">All Categories</option>
                <option value="DEVELOPER_TOOL">Developer Tools</option>
                <option value="BROWSER">Browsers</option>
                <option value="OPERATING_SYSTEM">Operating Systems</option>
                <option value="DATABASE">Databases</option>
                <option value="PRODUCTIVITY">Productivity</option>
                <option value="SECURITY">Security Software</option>
                <option value="COLLABORATION">Collaboration</option>
                <option value="BACKUP">Backup Tools</option>
                <option value="DEVICE_MANAGEMENT">Device Management</option>
              </select>

              <select
                value={productStatusFilter}
                onChange={(e) => setProductStatusFilter(e.target.value as VersionCheckStatus)}
                className="px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 focus:outline-none focus:border-indigo-500"
              >
                <option value="">All Statuses</option>
                <option value="UP_TO_DATE">Up to Date</option>
                <option value="UPDATE_AVAILABLE">Update Available</option>
                <option value="SECURITY_UPDATE_URGENT">Security Urgent</option>
                <option value="COMPATIBILITY_REVIEW">Compatibility Review</option>
                <option value="CHECK_FAILED">Check Failed</option>
                <option value="SOURCE_UNSUPPORTED">Manual Only</option>
              </select>
            </div>
          </div>

          {/* Products Table */}
          <Card className="overflow-hidden">
            {productsLoading ? (
              <div className="py-16 text-center text-xs text-slate-400">Loading software catalog...</div>
            ) : products.length === 0 ? (
              <div className="py-12">
                <EmptyState
                  title="No Software Products Found"
                  description="Try adjusting your search criteria or register a new software product into the inventory."
                  actionLabel={canManageAssets ? "Catalog New Product" : undefined}
                  onAction={
                    canManageAssets
                      ? () => {
                          setProductToEdit(null);
                          setProductModalOpen(true);
                        }
                      : undefined
                  }
                />
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                    <tr>
                      <th className="px-4 py-3">Product & Publisher</th>
                      <th className="px-4 py-3">Category</th>
                      <th className="px-4 py-3">Latest Release</th>
                      <th className="px-4 py-3">Version Source</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3 text-center">Endpoints</th>
                      <th className="px-4 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {products.map((p) => {
                      const isChecking = checkingProductId === p.id;
                      return (
                        <tr
                          key={p.id}
                          className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors group cursor-pointer"
                          onClick={() => {
                            setSelectedProductId(p.id);
                            setDetailModalOpen(true);
                          }}
                        >
                          <td className="px-4 py-3.5">
                            <div className="flex items-center gap-2.5">
                              <div>
                                <span className="font-bold text-slate-900 dark:text-white block group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                                  {p.name}
                                </span>
                                <span className="text-[11px] text-slate-400">{p.publisher}</span>
                              </div>
                            </div>
                          </td>

                          <td className="px-4 py-3.5">
                            <span className="font-medium text-slate-700 dark:text-slate-300">
                              {p.category.replace(/_/g, ' ')}
                            </span>
                          </td>

                          <td className="px-4 py-3.5 font-mono text-[11px]">
                            {p.currentLatestVersion ? (
                              <span className="font-semibold text-slate-900 dark:text-white">
                                v{p.currentLatestVersion}
                              </span>
                            ) : (
                              <span className="text-slate-400">N/A</span>
                            )}
                          </td>

                          <td className="px-4 py-3.5">
                            <span className="font-mono text-[10px] text-slate-600 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded border border-slate-200 dark:border-slate-700">
                              {p.versionCheckSource}
                            </span>
                          </td>

                          <td className="px-4 py-3.5">{getStatusBadge(p.checkStatus)}</td>

                          <td className="px-4 py-3.5 text-center font-semibold text-slate-700 dark:text-slate-300">
                            {p._count?.installations ?? p.installations?.length ?? 0}
                          </td>

                          <td
                            className="px-4 py-3.5 text-right space-x-1"
                            onClick={(e) => e.stopPropagation()}
                          >
                            {p.versionCheckSource !== 'NONE' && (
                              <Button
                                variant="ghost"
                                size="sm"
                                title="Run live version check"
                                icon={<RefreshCw className={`w-3.5 h-3.5 ${isChecking ? 'animate-spin' : ''}`} />}
                                onClick={() => handleSingleCheck(p.id, p.name)}
                                disabled={isChecking}
                              />
                            )}

                            {canManageAssets && (
                              <Button
                                variant="ghost"
                                size="sm"
                                title="Edit product"
                                icon={<Edit2 className="w-3.5 h-3.5 text-slate-500" />}
                                onClick={() => {
                                  setProductToEdit(p);
                                  setProductModalOpen(true);
                                }}
                              />
                            )}

                            {isAdmin && (
                              <Button
                                variant="ghost"
                                size="sm"
                                title="Delete product"
                                icon={<Trash2 className="w-3.5 h-3.5 text-rose-500" />}
                                onClick={() => {
                                  setDeleteTarget({ type: 'product', id: p.id, name: p.name });
                                  setDeleteConfirmOpen(true);
                                }}
                              />
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}

            {productPagination.totalPages > 1 && (
              <div className="p-3 border-t border-slate-100 dark:border-slate-800">
                <Pagination
                  meta={productPagination}
                  onPageChange={(page) => fetchProducts(page)}
                />
              </div>
            )}
          </Card>
        </div>
      )}

      {/* =====================================================================
          TAB 2: DEVICE INSTALLATIONS
          ===================================================================== */}
      {activeTab === 'installations' && (
        <div className="space-y-4">
          {/* Installations Filter Bar */}
          <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Search by device tag, asset name, or platform..."
                value={installationSearch}
                onChange={(e) => setInstallationSearch(e.target.value)}
                className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div className="flex items-center gap-2">
              <select
                value={installationStatusFilter}
                onChange={(e) => setInstallationStatusFilter(e.target.value as VersionCheckStatus)}
                className="px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 focus:outline-none focus:border-indigo-500"
              >
                <option value="">All Update Statuses</option>
                <option value="UP_TO_DATE">Up to Date</option>
                <option value="UPDATE_AVAILABLE">Update Available</option>
                <option value="SECURITY_UPDATE_URGENT">Security Urgent</option>
                <option value="COMPATIBILITY_REVIEW">Compatibility Review</option>
              </select>
            </div>
          </div>

          {/* Installations Table */}
          <Card className="overflow-hidden">
            {installationsLoading ? (
              <div className="py-16 text-center text-xs text-slate-400">Loading endpoint installations...</div>
            ) : installations.length === 0 ? (
              <div className="py-12">
                <EmptyState
                  title="No Installations Registered"
                  description="Deploy or register software installations to link them to physical organizational hardware assets."
                  actionLabel={canManageAssets ? "Register Installation" : undefined}
                  onAction={
                    canManageAssets
                      ? () => {
                          setInstallationToEdit(null);
                          setInstallationModalOpen(true);
                        }
                      : undefined
                  }
                />
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                    <tr>
                      <th className="px-4 py-3">Physical Hardware Asset</th>
                      <th className="px-4 py-3">Software Product</th>
                      <th className="px-4 py-3">Installed vs Latest</th>
                      <th className="px-4 py-3">Platform</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3">Assigned User</th>
                      <th className="px-4 py-3">License Allocation</th>
                      <th className="px-4 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {installations.map((inst) => (
                      <tr key={inst.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors">
                        <td className="px-4 py-3.5">
                          {inst.asset ? (
                            <div>
                              <span className="font-bold text-slate-900 dark:text-white block">
                                {inst.asset.name}
                              </span>
                              <span className="font-mono text-[11px] text-indigo-600 dark:text-indigo-400">
                                {inst.asset.assetTag}
                              </span>
                            </div>
                          ) : (
                            <span className="text-slate-400 italic">Unlinked / Virtual Host</span>
                          )}
                        </td>

                        <td className="px-4 py-3.5">
                          <span className="font-semibold text-slate-900 dark:text-white block">
                            {inst.product?.name}
                          </span>
                          <span className="text-[11px] text-slate-400">{inst.product?.publisher}</span>
                        </td>

                        <td className="px-4 py-3.5 font-mono text-[11px]">
                          <span className="font-bold text-slate-900 dark:text-white">v{inst.installedVersion}</span>
                          {inst.product?.currentLatestVersion && (
                            <span className="text-slate-400 block text-[10px]">
                              Latest: v{inst.product.currentLatestVersion}
                            </span>
                          )}
                        </td>

                        <td className="px-4 py-3.5 text-slate-600 dark:text-slate-400">
                          {inst.platform}
                        </td>

                        <td className="px-4 py-3.5">{getStatusBadge(inst.status)}</td>

                        <td className="px-4 py-3.5">
                          {inst.assignedUser ? (
                            <div className="flex items-center gap-1.5">
                              <UserIcon className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                              <span className="text-slate-700 dark:text-slate-300 font-medium">
                                {inst.assignedUser.name}
                              </span>
                            </div>
                          ) : (
                            <span className="text-slate-400">Depot / Shared</span>
                          )}
                        </td>

                        <td className="px-4 py-3.5">
                          {inst.licenseAllocation?.license ? (
                            <Badge status="ACTIVE" size="sm">
                              {inst.licenseAllocation.license.licenseName.slice(0, 18)}...
                            </Badge>
                          ) : (
                            <span className="text-[11px] text-slate-400">Unassigned Seat</span>
                          )}
                        </td>

                        <td className="px-4 py-3.5 text-right space-x-1">
                          {canManageAssets && (
                            <Button
                              variant="ghost"
                              size="sm"
                              title="Edit installation"
                              icon={<Edit2 className="w-3.5 h-3.5 text-slate-500" />}
                              onClick={() => {
                                setInstallationToEdit(inst);
                                setInstallationModalOpen(true);
                              }}
                            />
                          )}

                          {canManageAssets && (
                            <Button
                              variant="ghost"
                              size="sm"
                              title="De-register installation"
                              icon={<Trash2 className="w-3.5 h-3.5 text-rose-500" />}
                              onClick={() => {
                                setDeleteTarget({
                                  type: 'installation',
                                  id: inst.id,
                                  name: `${inst.product?.name} on ${inst.asset?.assetTag || 'Device'}`,
                                });
                                setDeleteConfirmOpen(true);
                              }}
                            />
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {installationPagination.totalPages > 1 && (
              <div className="p-3 border-t border-slate-100 dark:border-slate-800">
                <Pagination
                  meta={installationPagination}
                  onPageChange={(page) => fetchInstallations(page)}
                />
              </div>
            )}
          </Card>
        </div>
      )}

      {/* =====================================================================
          TAB 3: LICENSES & SUBSCRIPTIONS
          ===================================================================== */}
      {activeTab === 'licenses' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Search licenses by contract name or vendor..."
                value={licenseSearch}
                onChange={(e) => setLicenseSearch(e.target.value)}
                className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {licensesLoading ? (
              <div className="col-span-full py-16 text-center text-xs text-slate-400">Loading licenses...</div>
            ) : licenses.length === 0 ? (
              <div className="col-span-full py-12">
                <EmptyState
                  title="No Software Licenses"
                  description="Register enterprise software contracts to track purchased seat quotas and annual renewals."
                  actionLabel={canManageAssets ? "Add License Contract" : undefined}
                  onAction={
                    canManageAssets
                      ? () => {
                          setLicenseToEdit(null);
                          setLicenseModalOpen(true);
                        }
                      : undefined
                  }
                />
              </div>
            ) : (
              licenses.map((lic) => {
                const allocated = lic.allocatedSeats ?? lic.allocations?.length ?? 0;
                const total = lic.totalSeats;
                const percent = total > 0 ? Math.min(100, Math.round((allocated / total) * 100)) : 100;
                const isOverAllocated = allocated > total;

                return (
                  <Card key={lic.id} className="p-4 sm:p-5 flex flex-col justify-between space-y-4">
                    <div>
                      <div className="flex items-start justify-between gap-2 mb-2">
                        <div>
                          <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">
                            {lic.product?.name} • {lic.licenseType}
                          </span>
                          <h4 className="font-bold text-sm text-slate-900 dark:text-white mt-0.5 leading-snug">
                            {lic.licenseName}
                          </h4>
                          <span className="text-xs text-slate-500">{lic.vendor}</span>
                        </div>

                        {lic.status === 'OVER_ALLOCATED' ? (
                          <Badge status="OVER_ALLOCATED">Over-Allocated</Badge>
                        ) : lic.status === 'EXPIRING_SOON' ? (
                          <Badge status="EXPIRING_SOON">Expiring Soon</Badge>
                        ) : lic.status === 'EXPIRED' ? (
                          <Badge status="EXPIRED">Expired</Badge>
                        ) : (
                          <Badge status="ACTIVE">Active</Badge>
                        )}
                      </div>

                      {/* Internal Masked Inventory Key */}
                      <div className="mt-2.5 p-2 bg-slate-50 dark:bg-slate-800/40 rounded-lg border border-slate-200 dark:border-slate-800 flex items-center justify-between text-[11px]">
                        <span className="text-slate-400">Inventory ID:</span>
                        <span className="font-mono font-medium text-slate-700 dark:text-slate-300">
                          {lic.licenseKeyIdentifier || 'DEMO-INTERNAL-LIC'}
                        </span>
                      </div>

                      {/* Seat Allocation Meter */}
                      <div className="mt-3.5 space-y-1.5">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-medium text-slate-600 dark:text-slate-400">Seats Utilization</span>
                          <span className={`font-bold ${isOverAllocated ? 'text-rose-600' : 'text-slate-900 dark:text-white'}`}>
                            {allocated} / {total} seats ({percent}%)
                          </span>
                        </div>
                        <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                          <div
                            className={`h-full transition-all rounded-full ${
                              isOverAllocated
                                ? 'bg-rose-500'
                                : percent >= 90
                                ? 'bg-amber-500'
                                : 'bg-indigo-600'
                            }`}
                            style={{ width: `${percent}%` }}
                          />
                        </div>
                        {isOverAllocated && (
                          <p className="text-[11px] text-rose-500 font-semibold flex items-center gap-1 mt-1">
                            <AlertCircle className="w-3 h-3 shrink-0" />
                            Over-allocated by {allocated - total} seat(s)! True-up required.
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500">
                      <div>
                        <span className="text-[10px] text-slate-400 block">Annual Renewal</span>
                        <span className="font-semibold text-slate-900 dark:text-white">
                          ₹{Number(lic.renewalCost || 0).toLocaleString()}
                        </span>
                      </div>

                      <div className="flex items-center gap-1">
                        {canManageAssets && (
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => {
                              setLicenseForAllocation(lic);
                              setAllocateModalOpen(true);
                            }}
                          >
                            Allocate Seat
                          </Button>
                        )}

                        {canManageAssets && (
                          <Button
                            variant="ghost"
                            size="sm"
                            icon={<Edit2 className="w-3.5 h-3.5 text-slate-400" />}
                            onClick={() => {
                              setLicenseToEdit(lic);
                              setLicenseModalOpen(true);
                            }}
                          />
                        )}

                        {isAdmin && (
                          <Button
                            variant="ghost"
                            size="sm"
                            icon={<Trash2 className="w-3.5 h-3.5 text-rose-400" />}
                            onClick={() => {
                              setDeleteTarget({ type: 'license', id: lic.id, name: lic.licenseName });
                              setDeleteConfirmOpen(true);
                            }}
                          />
                        )}
                      </div>
                    </div>
                  </Card>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* =====================================================================
          TAB 4: SECURITY ADVISORIES & HISTORY
          ===================================================================== */}
      {activeTab === 'history' && (
        <div className="space-y-4">
          <Card className="p-4 sm:p-5">
            <CardHeader
              title="Verified Security Advisories & In-Fleet CVE Exposure"
              subtitle="Automated vulnerability matching against registered package versions"
            />

            <div className="space-y-3">
              {metrics && metrics.urgentSecurityUpdates > 0 ? (
                <div className="p-4 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 rounded-xl space-y-2">
                  <div className="flex items-center gap-2 text-rose-700 dark:text-rose-300 font-bold text-sm">
                    <ShieldAlert className="w-4 h-4 text-rose-600" />
                    <span>{metrics.urgentSecurityUpdates} Endpoints Require Urgent Security Remediation</span>
                  </div>
                  <p className="text-xs text-rose-600 dark:text-rose-300 leading-relaxed">
                    Vulnerabilities have been flagged in current production deployments (such as Node.js CVE-2024-36138). Upgrade these installations immediately to mitigate threat exposure.
                  </p>
                </div>
              ) : (
                <div className="p-4 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900/60 rounded-xl flex items-center gap-3">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                  <div>
                    <span className="font-bold text-sm text-emerald-800 dark:text-emerald-200 block">
                      All Registered Products Up to Date
                    </span>
                    <span className="text-xs text-emerald-600 dark:text-emerald-300">
                      No critical security advisories currently affect the active software inventory.
                    </span>
                  </div>
                </div>
              )}
            </div>
          </Card>
        </div>
      )}

      {/* Product Modal */}
      {productModalOpen && (
        <SoftwareProductModal
          isOpen={productModalOpen}
          onClose={() => setProductModalOpen(false)}
          productToEdit={productToEdit}
          onSuccess={() => {
            setProductModalOpen(false);
            fetchProducts(productPagination.page);
            fetchMetrics();
          }}
        />
      )}

      {/* Installation Modal */}
      {installationModalOpen && (
        <SoftwareInstallationModal
          isOpen={installationModalOpen}
          onClose={() => setInstallationModalOpen(false)}
          products={products}
          installationToEdit={installationToEdit}
          onSuccess={() => {
            setInstallationModalOpen(false);
            fetchInstallations(installationPagination.page);
            fetchMetrics();
          }}
        />
      )}

      {/* License Modal */}
      {licenseModalOpen && (
        <SoftwareLicenseModal
          isOpen={licenseModalOpen}
          onClose={() => setLicenseModalOpen(false)}
          products={products}
          licenseToEdit={licenseToEdit}
          onSuccess={() => {
            setLicenseModalOpen(false);
            fetchLicenses();
            fetchMetrics();
          }}
        />
      )}

      {/* Allocate Seat Modal */}
      {allocateModalOpen && licenseForAllocation && (
        <AllocateSeatModal
          isOpen={allocateModalOpen}
          onClose={() => {
            setAllocateModalOpen(false);
            setLicenseForAllocation(null);
          }}
          license={licenseForAllocation}
          installations={installations}
          onSuccess={() => {
            setAllocateModalOpen(false);
            setLicenseForAllocation(null);
            fetchLicenses();
            fetchMetrics();
          }}
        />
      )}

      {/* Detail Modal */}
      {detailModalOpen && selectedProductId && (
        <SoftwareProductDetailModal
          isOpen={detailModalOpen}
          productId={selectedProductId}
          onClose={() => {
            setDetailModalOpen(false);
            setSelectedProductId(null);
          }}
          onCheckSuccess={() => {
            fetchProducts(productPagination.page);
            fetchMetrics();
          }}
        />
      )}

      {/* Confirm Deletion Dialog */}
      {deleteConfirmOpen && deleteTarget && (
        <ConfirmDialog
          isOpen={deleteConfirmOpen}
          onClose={() => {
            setDeleteConfirmOpen(false);
            setDeleteTarget(null);
          }}
          onConfirm={handleDeleteConfirm}
          loading={deleteLoading}
          title={`Delete ${deleteTarget.type.charAt(0).toUpperCase() + deleteTarget.type.slice(1)}`}
          message={`Are you sure you want to delete '${deleteTarget.name}'? This action cannot be undone.`}
          confirmText="Confirm Delete"
          variant="danger"
        />
      )}
    </div>
  );
};
