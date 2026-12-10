import React, { useEffect, useState, useMemo } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Plus,
  Search,
  Laptop,
  Boxes,
  Layers,
  Eye,
  Edit2,
  Trash2,
  ArrowRightLeft,
  Calendar,
  MapPin,
  X,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  Clock,
  KeyRound,
  ExternalLink,
  ChevronRight,
  User as UserIcon,
  IndianRupee,
  Filter,
  Check,
  HardDrive,
  Cpu,
  Radio,
} from 'lucide-react';
import { assetsApi, GetAssetsParams } from '../../api/assets.api';
import { softwareApi } from '../../api/software.api';
import {
  Asset,
  AssetStatus,
  SoftwareProduct,
  SoftwareInstallation,
  SoftwareLicense,
  SoftwareCategory,
  VersionCheckStatus,
  PaginationMeta,
} from '../../types';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { Card } from '../../components/common/Card';
import { TableSkeleton } from '../../components/common/Skeleton';
import { EmptyState } from '../../components/common/EmptyState';
import { Pagination } from '../../components/common/Pagination';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';

// Hardware Modals
import { AssetModal } from './AssetModal';
import { AssignmentModal } from '../assignments/AssignmentModal';

// Software Modals
import { SoftwareProductModal } from '../software/components/SoftwareProductModal';
import { SoftwareInstallationModal } from '../software/components/SoftwareInstallationModal';
import { SoftwareLicenseModal } from '../software/components/SoftwareLicenseModal';
import { AllocateSeatModal } from '../software/components/AllocateSeatModal';
import { SoftwareProductDetailModal } from '../software/components/SoftwareProductDetailModal';

// Unified Asset Row
interface UnifiedAsset {
  id: string;
  type: 'HARDWARE' | 'SOFTWARE';
  assetTag: string;
  name: string;
  category: string;
  manufacturerOrPublisher: string;
  modelOrVersion: string;
  status: string;
  conditionOrAdvisory?: string;
  assignedOrDeployed: string;
  locationOrPlatform?: string;
  rfidUid?: string | null;
  cost?: number | null;
  rawHardware?: Asset;
  rawSoftware?: SoftwareProduct;
}

const SOFTWARE_CATEGORIES = [
  'Operating System',
  'Browser',
  'Developer Tool',
  'Productivity',
  'Database',
  'Security',
  'Collaboration',
  'Backup',
  'Device Management',
];

const HARDWARE_CATEGORIES = [
  'Laptop',
  'Desktop',
  'Developer Workstation',
  'Smartphone',
  'Tablet',
  'Monitor',
  'Docking Station',
  'Keyboard',
  'Mouse',
  'Webcam',
  'Headset',
  'Charger',
  'Peripherals',
  'Server',
  'NAS',
  'Backup Storage',
  'Storage Device',
  'UPS Unit',
  'Router',
  'Managed Switch',
  'Switch',
  'Wi-Fi Access Point',
  'Access Point',
  'Hardware Firewall',
  'Network Security Appliance',
  'Printer',
  'Scanner',
  'Projector',
  'Conference Display',
  'Conference-Room Equipment',
];

export const AssetsPage: React.FC = () => {
  const { canManageAssets, isAdmin } = useAuth();
  const { success, error } = useToast();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  // Active Tab: 'all' | 'hardware' | 'software' | 'installations' | 'licenses'
  const activeTab = (searchParams.get('tab') as 'all' | 'hardware' | 'software' | 'installations' | 'licenses') || 'all';
  const setActiveTab = (tab: 'all' | 'hardware' | 'software' | 'installations' | 'licenses') => {
    setSearchParams({ tab });
  };

  // Assets State (Loaded directly from Central Assets Table)
  const [allAssets, setAllAssets] = useState<Asset[]>([]);
  const [assetsLoading, setAssetsLoading] = useState(true);
  const [assetsPagination, setAssetsPagination] = useState<PaginationMeta>({
    page: 1,
    limit: 50,
    total: 0,
    totalPages: 1,
  });

  // Software Products State
  const [softwareProducts, setSoftwareProducts] = useState<SoftwareProduct[]>([]);
  const [softwareLoading, setSoftwareLoading] = useState(false);

  // Software Installations State
  const [installations, setInstallations] = useState<SoftwareInstallation[]>([]);
  const [installationsLoading, setInstallationsLoading] = useState(false);

  // Software Licenses State
  const [licenses, setLicenses] = useState<SoftwareLicense[]>([]);
  const [licensesLoading, setLicensesLoading] = useState(false);

  // Filter States
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'ALL' | 'HARDWARE' | 'SOFTWARE'>('ALL');
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [categoryFilter, setCategoryFilter] = useState<string>('');
  const [sortBy, setSortBy] = useState('createdAt');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');

  // Modals & Action States
  const [isAssetChoiceModalOpen, setIsAssetChoiceModalOpen] = useState(false);
  const [isAssetModalOpen, setIsAssetModalOpen] = useState(false);
  const [assetToEdit, setAssetToEdit] = useState<Asset | null>(null);
  const [assetToDelete, setAssetToDelete] = useState<Asset | null>(null);

  const [assignAssetTarget, setAssignAssetTarget] = useState<Asset | null>(null);

  // Software Modals
  const [productModalOpen, setProductModalOpen] = useState(false);
  const [productToEdit, setProductToEdit] = useState<SoftwareProduct | null>(null);
  const [productToDelete, setProductToDelete] = useState<SoftwareProduct | null>(null);

  const [installationModalOpen, setInstallationModalOpen] = useState(false);
  const [installationToEdit, setInstallationToEdit] = useState<SoftwareInstallation | null>(null);

  const [licenseModalOpen, setLicenseModalOpen] = useState(false);
  const [licenseToEdit, setLicenseToEdit] = useState<SoftwareLicense | null>(null);

  const [allocateModalOpen, setAllocateModalOpen] = useState(false);
  const [licenseForAllocation, setLicenseForAllocation] = useState<SoftwareLicense | null>(null);

  const [detailModalOpen, setDetailModalOpen] = useState(false);
  const [selectedProductId, setSelectedProductId] = useState<string | null>(null);

  const [checkingUpdatesId, setCheckingUpdatesId] = useState<string | null>(null);
  const [checkingAllUpdates, setCheckingAllUpdates] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);

  // Fetch Central Assets (Both Hardware and Software Assets)
  const fetchAssets = async (page = 1) => {
    setAssetsLoading(true);
    try {
      const params: GetAssetsParams = {
        page,
        limit: 100, // Load complete company inventory
        sortBy,
        sortOrder,
      };
      const res = await assetsApi.getAll(params);
      if (res.success && res.data) {
        setAllAssets(res.data);
        if (res.pagination) {
          setAssetsPagination(res.pagination);
        }
      }
    } catch (err: any) {
      error(err.message || 'Failed to load assets');
    } finally {
      setAssetsLoading(false);
    }
  };

  // Fetch Software Products
  const fetchSoftware = async () => {
    setSoftwareLoading(true);
    try {
      const res = await softwareApi.getProducts({ limit: 100 });
      if (res.success && res.data) {
        setSoftwareProducts(res.data);
      }
    } catch (err: any) {
      error(err.message || 'Failed to load software products');
    } finally {
      setSoftwareLoading(false);
    }
  };

  // Fetch Installations
  const fetchInstallations = async () => {
    setInstallationsLoading(true);
    try {
      const res = await softwareApi.getInstallations({ limit: 50 });
      if (res.success && res.data) {
        setInstallations(res.data);
      }
    } catch (err: any) {
      error(err.message || 'Failed to load software installations');
    } finally {
      setInstallationsLoading(false);
    }
  };

  // Fetch Licenses
  const fetchLicenses = async () => {
    setLicensesLoading(true);
    try {
      const res = await softwareApi.getLicenses({ limit: 50 });
      if (res.success && res.data) {
        setLicenses(res.data);
      }
    } catch (err: any) {
      error(err.message || 'Failed to load licenses');
    } finally {
      setLicensesLoading(false);
    }
  };

  useEffect(() => {
    fetchAssets();
    fetchSoftware();
  }, [sortBy, sortOrder]);

  useEffect(() => {
    if (activeTab === 'installations' && installations.length === 0) {
      fetchInstallations();
    } else if (activeTab === 'licenses' && licenses.length === 0) {
      fetchLicenses();
    }
  }, [activeTab]);

  // Transform Database Assets into Unified Catalog
  const unifiedAssets: UnifiedAsset[] = useMemo(() => {
    return allAssets.map((asset) => {
      const isSoftware =
        !!asset.softwareProductId ||
        SOFTWARE_CATEGORIES.some((cat) => cat.toLowerCase() === asset.category.toLowerCase()) ||
        asset.assetTag.startsWith('AST-SFT') ||
        asset.assetTag.startsWith('SW-');

      const activeAssignment = asset.assignments?.[0];
      const swProd = asset.softwareProduct;

      if (isSoftware) {
        const instCount = swProd?._count?.installations ?? (swProd as any)?.installations?.length ?? 0;
        const licCount = swProd?._count?.licenses ?? (swProd as any)?.licenses?.length ?? 0;

        return {
          id: asset.id,
          type: 'SOFTWARE',
          assetTag: asset.assetTag,
          name: asset.name,
          category: asset.category,
          manufacturerOrPublisher: asset.manufacturer || swProd?.publisher || 'Software Publisher',
          modelOrVersion:
            asset.model || (swProd?.currentLatestVersion ? `v${swProd.currentLatestVersion}` : 'Enterprise Edition'),
          status:
            swProd?.checkStatus ||
            (asset.condition === 'Security Update Urgent'
              ? 'SECURITY_UPDATE_URGENT'
              : asset.condition === 'Update Available'
              ? 'UPDATE_AVAILABLE'
              : 'UP_TO_DATE'),
          conditionOrAdvisory: swProd?.latestSecurityAdvisory || asset.condition || 'Verified Up to Date',
          assignedOrDeployed:
            instCount > 0
              ? `${instCount} ${instCount === 1 ? 'endpoint' : 'endpoints'} deployed`
              : activeAssignment?.user?.name
              ? `Assigned: ${activeAssignment.user.name}`
              : 'Enterprise Fleet License',
          locationOrPlatform: asset.location || 'Cloud / Global Fleet',
          cost: asset.purchasePrice ? Number(asset.purchasePrice) : null,
          rawHardware: asset,
          rawSoftware: swProd || undefined,
        };
      }

      return {
        id: asset.id,
        type: 'HARDWARE',
        assetTag: asset.assetTag,
        name: asset.name,
        category: asset.category,
        manufacturerOrPublisher: asset.manufacturer || 'Hardware Asset',
        modelOrVersion: asset.model || 'Standard',
        status: asset.status,
        conditionOrAdvisory: asset.condition || 'Good',
        assignedOrDeployed: activeAssignment?.user?.name
          ? `Assigned: ${activeAssignment.user.name}`
          : 'Depot / Available',
        locationOrPlatform: asset.location || 'Central Depot',
        rfidUid: asset.rfidUid || null,
        cost: asset.purchasePrice ? Number(asset.purchasePrice) : null,
        rawHardware: asset,
      };
    });
  }, [allAssets]);

  // Helper to apply shared search/status/category filters
  const matchesAssetFilters = (item: UnifiedAsset) => {
    if (statusFilter && item.status !== statusFilter) return false;
    if (categoryFilter && item.category.toLowerCase() !== categoryFilter.toLowerCase()) return false;

    if (search.trim()) {
      const q = search.toLowerCase();
      const matchTag = item.assetTag.toLowerCase().includes(q);
      const matchName = item.name.toLowerCase().includes(q);
      const matchCat = item.category.toLowerCase().includes(q);
      const matchMaker = item.manufacturerOrPublisher.toLowerCase().includes(q);
      const matchModel = item.modelOrVersion.toLowerCase().includes(q);
      const matchSerial = item.rawHardware?.serialNumber?.toLowerCase().includes(q) ?? false;
      const matchRfid = item.rfidUid?.toLowerCase().includes(q) ?? false;
      return matchTag || matchName || matchCat || matchMaker || matchModel || matchSerial || matchRfid;
    }

    return true;
  };

  // Separate Hardware and Software subsets
  const hardwareAssets = useMemo(() => {
    return unifiedAssets.filter((a) => a.type === 'HARDWARE' && matchesAssetFilters(a));
  }, [unifiedAssets, statusFilter, categoryFilter, search]);

  const softwareAssetsList = useMemo(() => {
    return unifiedAssets.filter((a) => a.type === 'SOFTWARE');
  }, [unifiedAssets]);

  // Filtered Unified List
  const filteredAssets = useMemo(() => {
    return unifiedAssets.filter((item) => {
      if (typeFilter === 'HARDWARE' && item.type !== 'HARDWARE') return false;
      if (typeFilter === 'SOFTWARE' && item.type !== 'SOFTWARE') return false;
      return matchesAssetFilters(item);
    });
  }, [unifiedAssets, typeFilter, statusFilter, categoryFilter, search]);

  // Check version for single software product
  const handleCheckVersion = async (productId: string, productName: string) => {
    setCheckingUpdatesId(productId);
    try {
      const res = await softwareApi.checkForUpdates(productId);
      if (res.success && res.data) {
        success(`Version check completed for ${productName}: Status is ${res.data.checkStatus}`);
        fetchAssets();
        fetchSoftware();
      }
    } catch (err: any) {
      error(err.message || 'Failed to check version');
    } finally {
      setCheckingUpdatesId(null);
    }
  };

  // Check all software updates
  const handleCheckAllUpdates = async () => {
    setCheckingAllUpdates(true);
    try {
      const res = await softwareApi.checkAllUpdates();
      if (res.success) {
        success('Live version check completed across all software products!');
        fetchAssets();
        fetchSoftware();
      }
    } catch (err: any) {
      error(err.message || 'Failed to check updates');
    } finally {
      setCheckingAllUpdates(false);
    }
  };

  // Delete Asset Confirm
  const handleDeleteAssetConfirm = async () => {
    if (!assetToDelete) return;
    setDeleteLoading(true);
    try {
      await assetsApi.delete(assetToDelete.id);
      success(`Asset ${assetToDelete.name} deleted successfully.`);
      setAssetToDelete(null);
      fetchAssets();
    } catch (err: any) {
      error(err.message || 'Failed to delete asset');
    } finally {
      setDeleteLoading(false);
    }
  };

  // Delete Software Product Confirm
  const handleDeleteSoftwareConfirm = async () => {
    if (!productToDelete) return;
    setDeleteLoading(true);
    try {
      await softwareApi.deleteProduct(productToDelete.id);
      success(`Software product ${productToDelete.name} deleted successfully.`);
      setProductToDelete(null);
      fetchAssets();
      fetchSoftware();
    } catch (err: any) {
      error(err.message || 'Failed to delete software product');
    } finally {
      setDeleteLoading(false);
    }
  };

  // Counts & Metrics
  const totalHardwareCount = hardwareAssets.length;
  const totalSoftwareCount = softwareAssetsList.length;
  const totalCombinedCount = unifiedAssets.length;
  const totalDeployments =
    hardwareAssets.filter((a) => a.status === 'ASSIGNED').length +
    softwareProducts.reduce((acc, p) => acc + ((p as any)._count?.installations ?? 0), 0);
  const urgentSecurityCount = softwareProducts.filter((p) => p.checkStatus === 'SECURITY_UPDATE_URGENT').length;
  const updatesAvailableCount = softwareProducts.filter((p) => p.checkStatus === 'UPDATE_AVAILABLE').length;

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-gray-900 dark:text-white flex items-center gap-2.5">
            <Layers className="w-7 h-7 text-indigo-600 dark:text-indigo-400" />
            Assets Inventory
          </h2>
          <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 mt-0.5">
            Unified catalog tracking physical hardware, software products, live version updates, and license allocations.
          </p>
        </div>

        {isAdmin && (
          <div className="flex items-center gap-2">
            {activeTab === 'software' && (
              <Button
                variant="outline"
                size="sm"
                icon={<RefreshCw className={`w-4 h-4 ${checkingAllUpdates ? 'animate-spin' : ''}`} />}
                onClick={handleCheckAllUpdates}
                disabled={checkingAllUpdates}
              >
                {checkingAllUpdates ? 'Checking...' : 'Check All Updates'}
              </Button>
            )}

            <Button
              variant="gradient"
              icon={<Plus className="w-4 h-4" />}
              onClick={() => {
                if (activeTab === 'hardware') {
                  setAssetToEdit(null);
                  setIsAssetModalOpen(true);
                } else if (activeTab === 'software') {
                  setProductToEdit(null);
                  setProductModalOpen(true);
                } else if (activeTab === 'installations') {
                  setInstallationToEdit(null);
                  setInstallationModalOpen(true);
                } else if (activeTab === 'licenses') {
                  setLicenseToEdit(null);
                  setLicenseModalOpen(true);
                } else {
                  setIsAssetChoiceModalOpen(true);
                }
              }}
            >
              Add New Asset
            </Button>
          </div>
        )}
      </div>

      {/* KPI Overview Telemetry Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3.5">
        <Card className="p-4 bg-gradient-to-br from-indigo-50/50 to-white dark:from-indigo-950/20 dark:to-slate-900 border-indigo-100 dark:border-indigo-900/40">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 uppercase tracking-wider">
              Total Assets
            </span>
            <Layers className="w-4 h-4 text-indigo-500" />
          </div>
          <p className="text-2xl font-bold text-slate-900 dark:text-white mt-1.5">{totalCombinedCount}</p>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">Hardware + Software</p>
        </Card>

        <Card className="p-4 bg-gradient-to-br from-blue-50/50 to-white dark:from-blue-950/20 dark:to-slate-900 border-blue-100 dark:border-blue-900/40">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-blue-600 dark:text-blue-400 uppercase tracking-wider">
              Hardware
            </span>
            <Laptop className="w-4 h-4 text-blue-500" />
          </div>
          <p className="text-2xl font-bold text-slate-900 dark:text-white mt-1.5">{totalHardwareCount}</p>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">Physical Devices</p>
        </Card>

        <Card className="p-4 bg-gradient-to-br from-purple-50/50 to-white dark:from-purple-950/20 dark:to-slate-900 border-purple-100 dark:border-purple-900/40">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-purple-600 dark:text-purple-400 uppercase tracking-wider">
              Software
            </span>
            <Boxes className="w-4 h-4 text-purple-500" />
          </div>
          <p className="text-2xl font-bold text-slate-900 dark:text-white mt-1.5">{totalSoftwareCount}</p>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">Software Assets</p>
        </Card>

        <Card className="p-4 bg-gradient-to-br from-emerald-50/50 to-white dark:from-emerald-950/20 dark:to-slate-900 border-emerald-100 dark:border-emerald-900/40">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider">
              Deployments
            </span>
            <CheckCircle2 className="w-4 h-4 text-emerald-500" />
          </div>
          <p className="text-2xl font-bold text-slate-900 dark:text-white mt-1.5">{totalDeployments}</p>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">Assigned & Installed</p>
        </Card>

        <Card className={`p-4 col-span-2 lg:col-span-1 bg-gradient-to-br ${
          urgentSecurityCount > 0
            ? 'from-rose-50/60 to-white dark:from-rose-950/20 dark:to-slate-900 border-rose-200 dark:border-rose-900/40'
            : 'from-slate-50/60 to-white dark:from-slate-900 dark:to-slate-900 border-slate-200 dark:border-slate-800'
        }`}>
          <div className="flex items-center justify-between">
            <span className={`text-xs font-semibold uppercase tracking-wider ${
              urgentSecurityCount > 0 ? 'text-rose-600 dark:text-rose-400' : 'text-slate-500'
            }`}>
              Security Alerts
            </span>
            <ShieldAlert className={`w-4 h-4 ${urgentSecurityCount > 0 ? 'text-rose-500' : 'text-slate-400'}`} />
          </div>
          <p className={`text-2xl font-bold mt-1.5 ${
            urgentSecurityCount > 0 ? 'text-rose-600 dark:text-rose-400' : 'text-slate-900 dark:text-white'
          }`}>
            {urgentSecurityCount}
          </p>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
            {urgentSecurityCount > 0 ? 'Urgent CVE Patches' : `${updatesAvailableCount} Updates Ready`}
          </p>
        </Card>
      </div>

      {/* Navigation Segment Tabs */}
      <div className="flex items-center gap-1.5 border-b border-slate-200 dark:border-slate-800 pb-2 overflow-x-auto">
        <button
          onClick={() => setActiveTab('all')}
          className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all flex items-center gap-2 cursor-pointer whitespace-nowrap ${
            activeTab === 'all'
              ? 'bg-indigo-600 text-white shadow-sm shadow-indigo-600/30'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <Layers className="w-4 h-4" />
          All Assets ({totalCombinedCount})
        </button>

        <button
          onClick={() => setActiveTab('hardware')}
          className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all flex items-center gap-2 cursor-pointer whitespace-nowrap ${
            activeTab === 'hardware'
              ? 'bg-blue-600 text-white shadow-sm shadow-blue-600/30'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <Laptop className="w-4 h-4" />
          Hardware Assets ({totalHardwareCount})
        </button>

        <button
          onClick={() => setActiveTab('software')}
          className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all flex items-center gap-2 cursor-pointer whitespace-nowrap ${
            activeTab === 'software'
              ? 'bg-purple-600 text-white shadow-sm shadow-purple-600/30'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <Boxes className="w-4 h-4" />
          Software Catalog ({totalSoftwareCount})
        </button>

        <button
          onClick={() => setActiveTab('installations')}
          className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all flex items-center gap-2 cursor-pointer whitespace-nowrap ${
            activeTab === 'installations'
              ? 'bg-indigo-600 text-white shadow-sm shadow-indigo-600/30'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <Cpu className="w-4 h-4" />
          Device Installations
        </button>

        <button
          onClick={() => setActiveTab('licenses')}
          className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all flex items-center gap-2 cursor-pointer whitespace-nowrap ${
            activeTab === 'licenses'
              ? 'bg-indigo-600 text-white shadow-sm shadow-indigo-600/30'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <KeyRound className="w-4 h-4" />
          Software Licenses
        </button>
      </div>

      {/* Search & Filter Bar */}
      <Card className="p-3.5 sm:p-4 space-y-3">
        <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
          {/* Search Box */}
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search assets by tag (AST-...), name, publisher, model, serial, RFID UID..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-8 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/60 dark:bg-slate-900 text-slate-900 dark:text-white placeholder-slate-400 focus:bg-white focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 outline-none transition-all"
            />
            {search && (
              <button
                onClick={() => setSearch('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Select Filters */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Asset Type Filter (Active on All Assets tab) */}
            {activeTab === 'all' && (
              <select
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value as any)}
                className="px-3 py-2 text-xs font-semibold rounded-xl border border-indigo-200 dark:border-indigo-900/60 bg-indigo-50/40 dark:bg-indigo-950/30 text-indigo-700 dark:text-indigo-300 focus:border-indigo-500 outline-none cursor-pointer"
              >
                <option value="ALL">All Asset Types</option>
                <option value="HARDWARE">Hardware Only</option>
                <option value="SOFTWARE">Software Only</option>
              </select>
            )}

            {/* Category Filter */}
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="px-3 py-2 text-xs font-medium rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 focus:border-indigo-500 outline-none cursor-pointer"
            >
              <option value="">All Categories</option>
              <optgroup label="Physical Hardware">
                {HARDWARE_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </optgroup>
              <optgroup label="Software Packages">
                {SOFTWARE_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </optgroup>
            </select>

            {/* Status Filter */}
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-2 text-xs font-medium rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 focus:border-indigo-500 outline-none cursor-pointer"
            >
              <option value="">All Statuses</option>
              <optgroup label="Hardware Status">
                <option value="AVAILABLE">Available</option>
                <option value="ASSIGNED">Assigned</option>
                <option value="UNDER_MAINTENANCE">Under Maintenance</option>
                <option value="DAMAGED">Damaged</option>
                <option value="RETIRED">Retired</option>
              </optgroup>
              <optgroup label="Software Updates">
                <option value="UP_TO_DATE">Up to Date</option>
                <option value="UPDATE_AVAILABLE">Update Available</option>
                <option value="SECURITY_UPDATE_URGENT">Security Update Urgent</option>
                <option value="COMPATIBILITY_REVIEW">Compatibility Review</option>
                <option value="CHECK_FAILED">Check Failed</option>
              </optgroup>
            </select>

            {/* Sort Order */}
            <select
              value={`${sortBy}-${sortOrder}`}
              onChange={(e) => {
                const [by, order] = e.target.value.split('-');
                setSortBy(by);
                setSortOrder(order as 'asc' | 'desc');
              }}
              className="px-3 py-2 text-xs font-medium rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 focus:border-indigo-500 outline-none cursor-pointer"
            >
              <option value="createdAt-desc">Newest Added</option>
              <option value="createdAt-asc">Oldest Added</option>
              <option value="name-asc">Name (A-Z)</option>
              <option value="name-desc">Name (Z-A)</option>
            </select>
          </div>
        </div>
      </Card>

      {/* ============================================================== */}
      {/* TAB 1: ALL ASSETS (UNIFIED HARDWARE & SOFTWARE INVENTORY) */}
      {/* ============================================================== */}
      {activeTab === 'all' && (
        <Card className="p-0 overflow-hidden">
          {assetsLoading ? (
            <div className="p-6">
              <TableSkeleton rows={10} cols={7} />
            </div>
          ) : filteredAssets.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm border-collapse">
                <thead>
                  <tr className="border-b border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/40 text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                    <th className="py-3.5 px-5">Type</th>
                    <th className="py-3.5 px-5">Asset Tag</th>
                    <th className="py-3.5 px-5">Asset Name</th>
                    <th className="py-3.5 px-5">Category</th>
                    <th className="py-3.5 px-5">Status & Compliance</th>
                    <th className="py-3.5 px-5">Deployment / Custody</th>
                    <th className="py-3.5 px-5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                  {filteredAssets.map((asset) => {
                    const isHw = asset.type === 'HARDWARE';

                    return (
                      <tr
                        key={`${asset.type}-${asset.id}`}
                        className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors group cursor-pointer"
                        onClick={(e) => {
                          if ((e.target as HTMLElement).closest('button')) return;
                          if (isHw) {
                            navigate(`/assets/${asset.id}`);
                          } else {
                            if (asset.rawSoftware?.id) {
                              setSelectedProductId(asset.rawSoftware.id);
                              setDetailModalOpen(true);
                            } else {
                              navigate(`/assets/${asset.id}`);
                            }
                          }
                        }}
                      >
                        {/* Type Badge */}
                        <td className="py-3.5 px-5">
                          {isHw ? (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800/50">
                              <Laptop className="w-3 h-3" />
                              Hardware
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-purple-50 dark:bg-purple-950/50 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-800/50">
                              <Boxes className="w-3 h-3" />
                              Software
                            </span>
                          )}
                        </td>

                        {/* Tag */}
                        <td className="py-3.5 px-5 font-mono text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                          <div>{asset.assetTag}</div>
                          {isHw && asset.rfidUid && (
                            <span
                              title={`RFID UID: ${asset.rfidUid}`}
                              className="mt-1 inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-medium bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/60"
                            >
                              <Radio className="w-2.5 h-2.5" />
                              RFID
                            </span>
                          )}
                        </td>

                        {/* Name & Maker */}
                        <td className="py-3.5 px-5">
                          <div>
                            <p className="font-medium text-slate-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                              {asset.name}
                            </p>
                            <p className="text-[11px] text-slate-400">
                              {asset.manufacturerOrPublisher}
                              {asset.modelOrVersion ? ` • ${asset.modelOrVersion}` : ''}
                            </p>
                          </div>
                        </td>

                        {/* Category */}
                        <td className="py-3.5 px-5 text-xs text-slate-600 dark:text-slate-300 font-medium">
                          {asset.category}
                        </td>

                        {/* Status */}
                        <td className="py-3.5 px-5">
                          <div className="flex flex-col gap-1 items-start">
                            <Badge status={asset.status} size="sm" />
                            {asset.conditionOrAdvisory && (
                              <span className="text-[10px] text-slate-400 truncate max-w-[170px]">
                                {asset.conditionOrAdvisory}
                              </span>
                            )}
                          </div>
                        </td>

                        {/* Deployment / Custody */}
                        <td className="py-3.5 px-5 text-xs text-slate-700 dark:text-slate-300">
                          <div className="flex items-center gap-1.5">
                            {isHw ? (
                              <UserIcon className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            ) : (
                              <Cpu className="w-3.5 h-3.5 text-purple-400 shrink-0" />
                            )}
                            <span className="truncate max-w-[170px]">{asset.assignedOrDeployed}</span>
                          </div>
                        </td>

                        {/* Actions */}
                        <td className="py-3.5 px-5 text-right" onClick={(e) => e.stopPropagation()}>
                          <div className="flex items-center justify-end gap-1.5">
                            {/* View Detail */}
                            <button
                              onClick={() => {
                                if (isHw) {
                                  navigate(`/assets/${asset.id}`);
                                } else if (asset.rawSoftware?.id) {
                                  setSelectedProductId(asset.rawSoftware.id);
                                  setDetailModalOpen(true);
                                } else {
                                  navigate(`/assets/${asset.id}`);
                                }
                              }}
                              title="View Details"
                              className="p-1.5 text-gray-500 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition-colors cursor-pointer"
                            >
                              <Eye className="w-4 h-4" />
                            </button>

                            {/* Quick Action: Assign for Hardware / Check Updates for Software */}
                            {isHw ? (
                              asset.status === 'AVAILABLE' && (
                                <button
                                  onClick={() => setAssignAssetTarget(asset.rawHardware || null)}
                                  title="Assign Hardware"
                                  className="p-1.5 text-gray-500 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition-colors cursor-pointer"
                                >
                                  <ArrowRightLeft className="w-4 h-4" />
                                </button>
                              )
                            ) : (
                              asset.rawSoftware?.id && (
                                <button
                                  onClick={() => handleCheckVersion(asset.rawSoftware!.id, asset.name)}
                                  disabled={checkingUpdatesId === asset.rawSoftware!.id}
                                  title="Check for Updates"
                                  className="p-1.5 text-gray-500 hover:text-purple-600 dark:hover:text-purple-400 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition-colors cursor-pointer"
                                >
                                  <RefreshCw
                                    className={`w-4 h-4 ${
                                      checkingUpdatesId === asset.rawSoftware!.id ? 'animate-spin text-purple-600' : ''
                                    }`}
                                  />
                                </button>
                              )
                            )}

                            {/* Edit */}
                            {canManageAssets && (
                              <button
                                onClick={() => {
                                  if (isHw) {
                                    setAssetToEdit(asset.rawHardware || null);
                                    setIsAssetModalOpen(true);
                                  } else if (asset.rawSoftware) {
                                    setProductToEdit(asset.rawSoftware);
                                    setProductModalOpen(true);
                                  } else {
                                    setAssetToEdit(asset.rawHardware || null);
                                    setIsAssetModalOpen(true);
                                  }
                                }}
                                title="Edit Asset"
                                className="p-1.5 text-gray-500 hover:text-amber-600 dark:hover:text-amber-400 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition-colors cursor-pointer"
                              >
                                <Edit2 className="w-4 h-4" />
                              </button>
                            )}

                            {/* Delete */}
                            {isAdmin && (
                              <button
                                onClick={() => {
                                  setAssetToDelete(asset.rawHardware || null);
                                }}
                                title="Delete Asset"
                                className="p-1.5 text-gray-500 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition-colors cursor-pointer"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="p-8">
              <EmptyState
                title="No assets found"
                description="No physical or software assets match your search query or filter criteria."
                actionLabel={isAdmin ? '+ Add New Asset' : undefined}
                onAction={() => setIsAssetChoiceModalOpen(true)}
              />
            </div>
          )}
        </Card>
      )}

      {/* ============================================================== */}
      {/* TAB 2: HARDWARE ASSETS VIEW */}
      {/* ============================================================== */}
      {activeTab === 'hardware' && (
        <Card className="p-0 overflow-hidden">
          {assetsLoading ? (
            <div className="p-6">
              <TableSkeleton rows={8} cols={6} />
            </div>
          ) : hardwareAssets.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm border-collapse">
                <thead>
                  <tr className="border-b border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/40 text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                    <th className="py-3.5 px-5">Asset Tag</th>
                    <th className="py-3.5 px-5">Asset Name</th>
                    <th className="py-3.5 px-5">Category</th>
                    <th className="py-3.5 px-5">Current Status</th>
                    <th className="py-3.5 px-5">Assigned To</th>
                    <th className="py-3.5 px-5">Location</th>
                    {canManageAssets && <th className="py-3.5 px-5 text-right">Actions</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                  {hardwareAssets.map((asset) => (
                    <tr
                      key={asset.id}
                      className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors group cursor-pointer"
                      onClick={(e) => {
                        if ((e.target as HTMLElement).closest('button')) return;
                        navigate(`/assets/${asset.id}`);
                      }}
                    >
                      <td className="py-3.5 px-5 font-mono text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                        <div>{asset.assetTag}</div>
                        {asset.rfidUid && (
                          <span
                            title={`RFID UID: ${asset.rfidUid}`}
                            className="mt-1 inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-medium bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/60"
                          >
                            <Radio className="w-2.5 h-2.5" />
                            RFID
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-5">
                        <p className="font-medium text-slate-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                          {asset.name}
                        </p>
                        <p className="text-[11px] text-slate-400">
                          {asset.manufacturerOrPublisher}
                          {asset.modelOrVersion ? ` • ${asset.modelOrVersion}` : ''}
                        </p>
                      </td>
                      <td className="py-3.5 px-5 text-xs text-slate-600 dark:text-slate-300 font-medium">
                        {asset.category}
                      </td>
                      <td className="py-3.5 px-5">
                        <Badge status={asset.status} size="sm" />
                      </td>
                      <td className="py-3.5 px-5 text-xs text-slate-700 dark:text-slate-300">
                        {asset.assignedOrDeployed}
                      </td>
                      <td className="py-3.5 px-5 text-xs text-gray-500 dark:text-gray-400">
                        {asset.locationOrPlatform ? (
                          <span className="inline-flex items-center gap-1 truncate max-w-[150px]">
                            <MapPin className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                            {asset.locationOrPlatform}
                          </span>
                        ) : (
                          '—'
                        )}
                      </td>
                      {canManageAssets && (
                        <td className="py-3.5 px-5 text-right" onClick={(e) => e.stopPropagation()}>
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              onClick={() => navigate(`/assets/${asset.id}`)}
                              title="View Details"
                              className="p-1.5 text-gray-500 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition-colors cursor-pointer"
                            >
                              <Eye className="w-4 h-4" />
                            </button>
                            {asset.status === 'AVAILABLE' && (
                              <button
                                onClick={() => setAssignAssetTarget(asset.rawHardware || null)}
                                title="Assign Asset"
                                className="p-1.5 text-gray-500 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition-colors cursor-pointer"
                              >
                                <ArrowRightLeft className="w-4 h-4" />
                              </button>
                            )}
                            <button
                              onClick={() => {
                                setAssetToEdit(asset.rawHardware || null);
                                setIsAssetModalOpen(true);
                              }}
                              title="Edit Asset"
                              className="p-1.5 text-gray-500 hover:text-amber-600 dark:hover:text-amber-400 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition-colors cursor-pointer"
                            >
                              <Edit2 className="w-4 h-4" />
                            </button>
                            {isAdmin && (
                              <button
                                onClick={() => setAssetToDelete(asset.rawHardware || null)}
                                title="Delete Asset"
                                className="p-1.5 text-gray-500 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition-colors cursor-pointer"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="p-8">
              <EmptyState
                title="No hardware assets found"
                description="No physical devices registered in the inventory."
                actionLabel={isAdmin ? '+ Add Hardware Asset' : undefined}
                onAction={() => {
                  setAssetToEdit(null);
                  setIsAssetModalOpen(true);
                }}
              />
            </div>
          )}
        </Card>
      )}

      {/* ============================================================== */}
      {/* TAB 3: SOFTWARE CATALOG & VERSION CHECKING VIEW */}
      {/* ============================================================== */}
      {activeTab === 'software' && (
        <Card className="p-0 overflow-hidden">
          {softwareLoading ? (
            <div className="p-6">
              <TableSkeleton rows={8} cols={6} />
            </div>
          ) : softwareProducts.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm border-collapse">
                <thead>
                  <tr className="border-b border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/40 text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                    <th className="py-3.5 px-5">Software Product</th>
                    <th className="py-3.5 px-5">Publisher</th>
                    <th className="py-3.5 px-5">Category</th>
                    <th className="py-3.5 px-5">Latest Verified Version</th>
                    <th className="py-3.5 px-5">Update Status</th>
                    <th className="py-3.5 px-5">Deployments</th>
                    <th className="py-3.5 px-5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                  {softwareProducts.map((product) => {
                    const instCount = (product as any)._count?.installations ?? 0;
                    const licCount = (product as any)._count?.licenses ?? 0;

                    return (
                      <tr
                        key={product.id}
                        className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors group cursor-pointer"
                        onClick={(e) => {
                          if ((e.target as HTMLElement).closest('button')) return;
                          setSelectedProductId(product.id);
                          setDetailModalOpen(true);
                        }}
                      >
                        <td className="py-3.5 px-5 font-medium text-slate-900 dark:text-white">
                          <div className="flex items-center gap-2.5">
                            <div className="w-7 h-7 rounded-lg bg-purple-100 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 flex items-center justify-center font-bold text-xs shrink-0 border border-purple-200 dark:border-purple-800/60">
                              <Boxes className="w-3.5 h-3.5" />
                            </div>
                            <p className="group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                              {product.name}
                            </p>
                          </div>
                        </td>

                        <td className="py-3.5 px-5 text-xs text-slate-600 dark:text-slate-300">
                          {product.publisher}
                        </td>

                        <td className="py-3.5 px-5 text-xs text-slate-600 dark:text-slate-300 font-medium">
                          {product.category.replace(/_/g, ' ')}
                        </td>

                        <td className="py-3.5 px-5">
                          <span className="font-mono text-xs font-semibold px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200">
                            {product.currentLatestVersion ? `v${product.currentLatestVersion}` : 'N/A'}
                          </span>
                        </td>

                        <td className="py-3.5 px-5">
                          <div className="flex flex-col gap-1 items-start">
                            <Badge status={product.checkStatus} size="sm" />
                            {product.latestSecurityAdvisory && (
                              <span className="text-[10px] text-rose-600 dark:text-rose-400 font-semibold truncate max-w-[180px]">
                                {product.latestSecurityAdvisory}
                              </span>
                            )}
                          </div>
                        </td>

                        <td className="py-3.5 px-5 text-xs text-slate-600 dark:text-slate-300">
                          <p className="font-semibold text-slate-800 dark:text-slate-200">
                            {instCount} {instCount === 1 ? 'installation' : 'installations'}
                          </p>
                          <p className="text-[10px] text-slate-400">{licCount} license contracts</p>
                        </td>

                        <td className="py-3.5 px-5 text-right" onClick={(e) => e.stopPropagation()}>
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              onClick={() => {
                                setSelectedProductId(product.id);
                                setDetailModalOpen(true);
                              }}
                              title="Product Details"
                              className="p-1.5 text-gray-500 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition-colors cursor-pointer"
                            >
                              <Eye className="w-4 h-4" />
                            </button>

                            <button
                              onClick={() => handleCheckVersion(product.id, product.name)}
                              disabled={checkingUpdatesId === product.id}
                              title="Check for Updates"
                              className="p-1.5 text-gray-500 hover:text-purple-600 dark:hover:text-purple-400 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition-colors cursor-pointer"
                            >
                              <RefreshCw
                                className={`w-4 h-4 ${
                                  checkingUpdatesId === product.id ? 'animate-spin text-purple-600' : ''
                                }`}
                              />
                            </button>

                            {canManageAssets && (
                              <button
                                onClick={() => {
                                  setProductToEdit(product);
                                  setProductModalOpen(true);
                                }}
                                title="Edit Product"
                                className="p-1.5 text-gray-500 hover:text-amber-600 dark:hover:text-amber-400 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition-colors cursor-pointer"
                              >
                                <Edit2 className="w-4 h-4" />
                              </button>
                            )}

                            {isAdmin && (
                              <button
                                onClick={() => setProductToDelete(product)}
                                title="Delete Product"
                                className="p-1.5 text-gray-500 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition-colors cursor-pointer"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="p-8">
              <EmptyState
                title="No software products found"
                description="Catalog your software packages to start tracking versions and CVEs."
                actionLabel={isAdmin ? '+ Add Software Product' : undefined}
                onAction={() => {
                  setProductToEdit(null);
                  setProductModalOpen(true);
                }}
              />
            </div>
          )}
        </Card>
      )}

      {/* ============================================================== */}
      {/* TAB 4: DEVICE INSTALLATIONS VIEW */}
      {/* ============================================================== */}
      {activeTab === 'installations' && (
        <Card className="p-0 overflow-hidden">
          {installationsLoading ? (
            <div className="p-6">
              <TableSkeleton rows={8} cols={6} />
            </div>
          ) : installations.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm border-collapse">
                <thead>
                  <tr className="border-b border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/40 text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                    <th className="py-3.5 px-5">Software Package</th>
                    <th className="py-3.5 px-5">Installed Version</th>
                    <th className="py-3.5 px-5">Target Hardware Asset</th>
                    <th className="py-3.5 px-5">Assigned Employee</th>
                    <th className="py-3.5 px-5">Platform OS</th>
                    <th className="py-3.5 px-5">Status</th>
                    {canManageAssets && <th className="py-3.5 px-5 text-right">Actions</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                  {installations.map((inst) => (
                    <tr key={inst.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors">
                      <td className="py-3.5 px-5 font-medium text-slate-900 dark:text-white">
                        {inst.product?.name || 'Unknown Software'}
                      </td>
                      <td className="py-3.5 px-5 font-mono text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                        v{inst.installedVersion}
                      </td>
                      <td className="py-3.5 px-5 text-xs text-slate-700 dark:text-slate-300">
                        {inst.asset ? (
                          <span
                            onClick={() => navigate(`/assets/${inst.asset?.id}`)}
                            className="font-mono text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
                          >
                            {inst.asset.assetTag} ({inst.asset.name})
                          </span>
                        ) : (
                          <span className="text-slate-400 italic">Unassigned Device</span>
                        )}
                      </td>
                      <td className="py-3.5 px-5 text-xs text-slate-700 dark:text-slate-300">
                        {inst.assignedUser?.name || 'Unassigned'}
                      </td>
                      <td className="py-3.5 px-5 text-xs text-slate-500 dark:text-slate-400">
                        {inst.platform}
                      </td>
                      <td className="py-3.5 px-5">
                        <Badge status={inst.status} size="sm" />
                      </td>
                      {canManageAssets && (
                        <td className="py-3.5 px-5 text-right">
                          <button
                            onClick={() => {
                              setInstallationToEdit(inst);
                              setInstallationModalOpen(true);
                            }}
                            className="p-1.5 text-gray-500 hover:text-amber-600 rounded-lg cursor-pointer"
                            title="Edit Installation"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="p-8">
              <EmptyState
                title="No installations recorded"
                description="Register device installations to map software packages to physical hardware endpoints."
                actionLabel={isAdmin ? '+ Register Installation' : undefined}
                onAction={() => {
                  setInstallationToEdit(null);
                  setInstallationModalOpen(true);
                }}
              />
            </div>
          )}
        </Card>
      )}

      {/* ============================================================== */}
      {/* TAB 5: SOFTWARE LICENSES VIEW */}
      {/* ============================================================== */}
      {activeTab === 'licenses' && (
        <Card className="p-0 overflow-hidden">
          {licensesLoading ? (
            <div className="p-6">
              <TableSkeleton rows={8} cols={6} />
            </div>
          ) : licenses.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm border-collapse">
                <thead>
                  <tr className="border-b border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/40 text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                    <th className="py-3.5 px-5">License Contract</th>
                    <th className="py-3.5 px-5">Vendor</th>
                    <th className="py-3.5 px-5">Type</th>
                    <th className="py-3.5 px-5">Seat Allocation</th>
                    <th className="py-3.5 px-5">Annual Spend</th>
                    <th className="py-3.5 px-5">Expiry Date</th>
                    <th className="py-3.5 px-5">Status</th>
                    {canManageAssets && <th className="py-3.5 px-5 text-right">Actions</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                  {licenses.map((lic) => {
                    const allocatedCount = (lic as any)._count?.allocations ?? lic.allocations?.length ?? 0;
                    const availableCount = Math.max(0, lic.totalSeats - allocatedCount);
                    const isOverAllocated = allocatedCount > lic.totalSeats;

                    return (
                      <tr key={lic.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors">
                        <td className="py-3.5 px-5">
                          <p className="font-semibold text-slate-900 dark:text-white">{lic.licenseName}</p>
                          <p className="text-[11px] text-slate-400">{lic.product?.name}</p>
                        </td>
                        <td className="py-3.5 px-5 text-xs text-slate-600 dark:text-slate-300">{lic.vendor}</td>
                        <td className="py-3.5 px-5 text-xs text-slate-600 dark:text-slate-300 font-medium">
                          {lic.licenseType.replace(/_/g, ' ')}
                        </td>
                        <td className="py-3.5 px-5">
                          <div className="flex items-center gap-2">
                            <span className={`font-mono text-xs font-bold ${
                              isOverAllocated ? 'text-rose-600' : 'text-slate-800 dark:text-slate-200'
                            }`}>
                              {allocatedCount} / {lic.totalSeats} seats
                            </span>
                            <span className="text-[10px] text-slate-400">({availableCount} free)</span>
                          </div>
                        </td>
                        <td className="py-3.5 px-5 text-xs font-semibold text-slate-800 dark:text-slate-200">
                          ₹{Number(lic.renewalCost || lic.cost || 0).toLocaleString()}
                        </td>
                        <td className="py-3.5 px-5 text-xs text-slate-500 dark:text-slate-400">
                          {lic.expiryDate ? new Date(lic.expiryDate).toLocaleDateString() : 'Perpetual'}
                        </td>
                        <td className="py-3.5 px-5">
                          <Badge status={lic.status} size="sm" />
                        </td>
                        {canManageAssets && (
                          <td className="py-3.5 px-5 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                onClick={() => {
                                  setLicenseForAllocation(lic);
                                  setAllocateModalOpen(true);
                                }}
                                title="Allocate Seat"
                                className="p-1.5 text-gray-500 hover:text-indigo-600 rounded-lg cursor-pointer"
                              >
                                <ArrowRightLeft className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => {
                                  setLicenseToEdit(lic);
                                  setLicenseModalOpen(true);
                                }}
                                title="Edit Contract"
                                className="p-1.5 text-gray-500 hover:text-amber-600 rounded-lg cursor-pointer"
                              >
                                <Edit2 className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="p-8">
              <EmptyState
                title="No software licenses found"
                description="Track enterprise contracts, purchased seats, and renewal expenses."
                actionLabel={isAdmin ? '+ Add License Contract' : undefined}
                onAction={() => {
                  setLicenseToEdit(null);
                  setLicenseModalOpen(true);
                }}
              />
            </div>
          )}
        </Card>
      )}

      {/* ============================================================== */}
      {/* CHOICE MODAL: ADD HARDWARE OR SOFTWARE */}
      {/* ============================================================== */}
      {isAssetChoiceModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
          <Card className="w-full max-w-md p-6 bg-white dark:bg-[#111827] border-slate-200 dark:border-slate-800 shadow-2xl">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
              <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Plus className="w-5 h-5 text-indigo-600" />
                Select Asset Type to Register
              </h3>
              <button
                onClick={() => setIsAssetChoiceModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-slate-500 dark:text-slate-400 my-4">
              AssetFlow supports physical hardware inventory and managed software asset packages. Choose which type of asset you want to create:
            </p>

            <div className="space-y-3">
              <button
                onClick={() => {
                  setIsAssetChoiceModalOpen(false);
                  setAssetToEdit(null);
                  setIsAssetModalOpen(true);
                }}
                className="w-full flex items-center gap-3.5 p-3.5 rounded-xl border border-blue-200 dark:border-blue-900/60 bg-blue-50/40 dark:bg-blue-950/20 hover:bg-blue-100/60 dark:hover:bg-blue-900/30 transition-all text-left cursor-pointer group"
              >
                <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0 shadow-sm shadow-blue-500/30">
                  <Laptop className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-slate-900 dark:text-white group-hover:text-blue-600 transition-colors">
                    Hardware Asset
                  </h4>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Laptops, Workstations, Servers, Routers, Switches, Firewalls, Displays
                  </p>
                </div>
              </button>

              <button
                onClick={() => {
                  setIsAssetChoiceModalOpen(false);
                  setProductToEdit(null);
                  setProductModalOpen(true);
                }}
                className="w-full flex items-center gap-3.5 p-3.5 rounded-xl border border-purple-200 dark:border-purple-900/60 bg-purple-50/40 dark:bg-purple-950/20 hover:bg-purple-100/60 dark:hover:bg-purple-900/30 transition-all text-left cursor-pointer group"
              >
                <div className="w-10 h-10 rounded-xl bg-purple-600 text-white flex items-center justify-center shrink-0 shadow-sm shadow-purple-500/30">
                  <Boxes className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-slate-900 dark:text-white group-hover:text-purple-600 transition-colors">
                    Software Asset
                  </h4>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Operating Systems, IDEs, Databases, Productivity Suites, Cloud Apps
                  </p>
                </div>
              </button>

              <button
                onClick={() => {
                  setIsAssetChoiceModalOpen(false);
                  setInstallationToEdit(null);
                  setInstallationModalOpen(true);
                }}
                className="w-full flex items-center gap-3.5 p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-900 hover:bg-slate-100 transition-all text-left cursor-pointer group"
              >
                <div className="w-10 h-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center shrink-0 shadow-sm shadow-indigo-500/30">
                  <Cpu className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-slate-900 dark:text-white group-hover:text-indigo-600 transition-colors">
                    Device Software Installation
                  </h4>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Link installed software package instances to physical hardware
                  </p>
                </div>
              </button>
            </div>
          </Card>
        </div>
      )}

      {/* ============================================================== */}
      {/* HARDWARE MODALS */}
      {/* ============================================================== */}
      {isAssetModalOpen && (
        <AssetModal
          isOpen={isAssetModalOpen}
          onClose={() => {
            setIsAssetModalOpen(false);
            setAssetToEdit(null);
          }}
          onSuccess={() => {
            setIsAssetModalOpen(false);
            setAssetToEdit(null);
            fetchAssets();
          }}
          assetToEdit={assetToEdit}
        />
      )}

      {assignAssetTarget && (
        <AssignmentModal
          isOpen={!!assignAssetTarget}
          preselectedAssetId={assignAssetTarget.id}
          onClose={() => setAssignAssetTarget(null)}
          onSuccess={() => {
            setAssignAssetTarget(null);
            fetchAssets();
          }}
        />
      )}

      {assetToDelete && (
        <ConfirmDialog
          isOpen={!!assetToDelete}
          title="Delete Asset"
          message={`Are you sure you want to permanently delete '${assetToDelete.name}' (${assetToDelete.assetTag})? This action cannot be undone.`}
          confirmText="Delete Asset"
          variant="danger"
          loading={deleteLoading}
          onClose={() => setAssetToDelete(null)}
          onConfirm={handleDeleteAssetConfirm}
        />
      )}

      {/* ============================================================== */}
      {/* SOFTWARE MODALS */}
      {/* ============================================================== */}
      {productModalOpen && (
        <SoftwareProductModal
          isOpen={productModalOpen}
          onClose={() => {
            setProductModalOpen(false);
            setProductToEdit(null);
          }}
          onSuccess={() => {
            setProductModalOpen(false);
            setProductToEdit(null);
            fetchAssets();
            fetchSoftware();
          }}
          productToEdit={productToEdit}
        />
      )}

      {installationModalOpen && (
        <SoftwareInstallationModal
          isOpen={installationModalOpen}
          onClose={() => {
            setInstallationModalOpen(false);
            setInstallationToEdit(null);
          }}
          onSuccess={() => {
            setInstallationModalOpen(false);
            setInstallationToEdit(null);
            fetchInstallations();
          }}
          products={softwareProducts}
          installationToEdit={installationToEdit}
        />
      )}

      {licenseModalOpen && (
        <SoftwareLicenseModal
          isOpen={licenseModalOpen}
          onClose={() => {
            setLicenseModalOpen(false);
            setLicenseToEdit(null);
          }}
          onSuccess={() => {
            setLicenseModalOpen(false);
            setLicenseToEdit(null);
            fetchLicenses();
          }}
          products={softwareProducts}
          licenseToEdit={licenseToEdit}
        />
      )}

      {allocateModalOpen && licenseForAllocation && (
        <AllocateSeatModal
          isOpen={allocateModalOpen}
          onClose={() => {
            setAllocateModalOpen(false);
            setLicenseForAllocation(null);
          }}
          onSuccess={() => {
            setAllocateModalOpen(false);
            setLicenseForAllocation(null);
            fetchLicenses();
          }}
          license={licenseForAllocation}
          installations={installations}
        />
      )}

      {detailModalOpen && selectedProductId && (
        <SoftwareProductDetailModal
          isOpen={detailModalOpen}
          onClose={() => {
            setDetailModalOpen(false);
            setSelectedProductId(null);
          }}
          productId={selectedProductId}
          onCheckSuccess={() => {
            fetchAssets();
            fetchSoftware();
          }}
        />
      )}

      {productToDelete && (
        <ConfirmDialog
          isOpen={!!productToDelete}
          title="Delete Software Product"
          message={`Are you sure you want to permanently delete '${productToDelete.name}'? All related installations and licenses will be deleted.`}
          confirmText="Delete Product"
          variant="danger"
          loading={deleteLoading}
          onClose={() => setProductToDelete(null)}
          onConfirm={handleDeleteSoftwareConfirm}
        />
      )}
    </div>
  );
};
